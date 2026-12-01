/**
 * Pedidos FRAGMENTADOS: cada pedido se escribe SOLO en el nodo de la región del local que lo atiende
 * (Sierra local · Costa Azure · Oriente AWS). El servidor recalcula todo con la réplica del catálogo
 * de ese nodo: el navegador solo envía ids y cantidades.
 */
import type { Request, Response } from "express";
import sql from "mssql";
import { PREFIJO_REGION, REGIONS, type Region, esRegion, pool } from "./db/nodos.ts";
import { producto as leerProducto } from "./catalogo.ts";
import { usuarioDe } from "./auth.ts";
import { MAQUINA, maquinaActual } from "./maquina.ts";
import { consolidarPedido } from "./db/replicacion.ts";

export const ENVIO_DOMICILIO = 2.3; // costo real de kfc.com.ec (api/shippingCost, IVA incluido)
const METODOS = new Set(["efectivo", "tarjeta", "transferencia", "punto_venta"]);

export type CuponFila = { codigo: string; titulo: string; descripcion: string | null; tipo: "PORCENTAJE" | "MONTO"; valor: number; minimoCompra: number; region: string | null; catalogoId: number | null; imagen: string | null; desde: Date; hasta: Date; activo: boolean };

/** Valida un cupón contra la réplica del nodo y devuelve el descuento (o el motivo del rechazo). */
export async function evaluarCupon(nodo: sql.ConnectionPool, codigo: string, region: Region, catalogoId: number, subtotal: number): Promise<{ ok: true; cupon: CuponFila; descuento: number } | { ok: false; error: string }> {
  const r = await nodo.request().input("c", sql.NVarChar(30), codigo.trim().toUpperCase()).query(`SELECT * FROM dbo.Cupon WHERE codigo = @c`);
  const c = r.recordset[0] as CuponFila | undefined;
  const hoy = new Date().toISOString().slice(0, 10);
  if (!c || !c.activo) return { ok: false, error: "El código no existe o no está activo" };
  if (hoy < new Date(c.desde).toISOString().slice(0, 10) || hoy > new Date(c.hasta).toISOString().slice(0, 10)) return { ok: false, error: "El cupón no está vigente" };
  if (c.region && c.region !== region) return { ok: false, error: `Este cupón solo es válido en locales de la ${c.region[0].toUpperCase()}${c.region.slice(1)}` };
  if (c.catalogoId && c.catalogoId !== catalogoId) return { ok: false, error: c.catalogoId === 3 ? "Este cupón solo es válido en KFC Express" : "Este cupón solo es válido a domicilio" };
  if (subtotal < Number(c.minimoCompra)) return { ok: false, error: `Compra mínima de $${Number(c.minimoCompra).toFixed(2)} para usar este cupón` };
  const d = c.tipo === "PORCENTAJE" ? r2(subtotal * Number(c.valor) / 100) : Math.min(Number(c.valor), subtotal);
  return { ok: true, cupon: c, descuento: r2(d) };
}
const r2 = (n: number) => Math.round(n * 100) / 100;

class ErrorValidacion extends Error {}

type OpcionIn = { preguntaId: number; respuestaId: number; cantidad?: number };
type LineaIn = { productoId: number; cantidad: number; opciones?: OpcionIn[] };

/** Busca el local en Main (unión de fragmentos); si Main cae, pregunta a las 3 regiones en paralelo. */
async function buscarLocal(localId: number): Promise<{ localId: number; nombre: string; region: Region; delivery: boolean; pickup: boolean }> {
  const q = `SELECT localId, nombre, region, delivery, pickup FROM dbo.Local WHERE localId = @l AND activo = 1`;
  try {
    const r = await (await pool("main")).request().input("l", sql.Int, localId).query(q);
    if (r.recordset[0]) return r.recordset[0];
  } catch { /* Main caído: localización distribuida */ }
  const rs = await Promise.allSettled(REGIONS.map(async (reg) => (await (await pool(reg)).request().input("l", sql.Int, localId).query(q)).recordset[0]));
  const hit = rs.find((x) => x.status === "fulfilled" && x.value) as PromiseFulfilledResult<any> | undefined;
  if (!hit) throw new ErrorValidacion("El local seleccionado no existe");
  return hit.value;
}

const NOMBRE_REGION: Record<Region, string> = { sierra: "la Sierra", costa: "la Costa", oriente: "la Amazonía" };

/** Local para una máquina: se lee de SU nodo; si no está ahí es de otra región (fragmento ajeno). */
async function localDeMaquina(region: Region, localId: number) {
  const r = await (await pool(region)).request().input("l", sql.Int, localId)
    .query(`SELECT localId, nombre, region, delivery, pickup FROM dbo.Local WHERE localId = @l AND activo = 1`);
  if (!r.recordset[0]) throw new ErrorValidacion(`Esta máquina solo atiende locales de ${NOMBRE_REGION[region]}`);
  return r.recordset[0] as { localId: number; nombre: string; region: Region; delivery: boolean; pickup: boolean };
}

const conTimeout = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error("tiempo de espera agotado")), ms))]);

export async function crearPedido(req: Request, res: Response) {
  try {
    const b = req.body ?? {};
    const usuario = usuarioDe(req);
    // Máquina de autoservicio: retiro en cualquier local de SU región, y escribe solo en SU BD
    const maq = maquinaActual();
    if (MAQUINA && !maq) throw new ErrorValidacion("La máquina no pudo leer su configuración de la base de datos");
    if (maq) {
      if (b.localId == null) b.localId = maq.local.localId;   // por defecto, el local donde está la máquina
      b.catalogoId = 3;
    }
    const consumo = maq ? (b.consumo === "servirse" ? "servirse" : "llevar") : (b.consumo === "servirse" || b.consumo === "llevar" ? b.consumo : null);
    const localId = Number(b.localId), catalogoId = Number(b.catalogoId);
    if (!Number.isInteger(localId) || ![1, 3].includes(catalogoId)) throw new ErrorValidacion("Local o catálogo inválido");
    const modalidad = catalogoId === 1 ? "domicilio" : "retiro";
    const metodo = String(b.metodoPago ?? "efectivo");
    if (!METODOS.has(metodo)) throw new ErrorValidacion("Método de pago inválido");
    const nombre = String(b.cliente?.nombre ?? (usuario ? `${usuario.nombre} ${usuario.apellido}` : "")).trim();
    if (!nombre) throw new ErrorValidacion("El nombre es obligatorio");
    const direccion = modalidad === "domicilio" ? String(b.direccion ?? "").trim() : null;
    if (modalidad === "domicilio" && !direccion) throw new ErrorValidacion("La dirección de entrega es obligatoria");
    const lineas: LineaIn[] = Array.isArray(b.lineas) ? b.lineas : [];
    if (!lineas.length || lineas.length > 30) throw new ErrorValidacion("El carrito está vacío");

    // La máquina no depende de Main: busca el local en su propia BD, que solo tiene el fragmento de su región
    const local = maq ? await localDeMaquina(maq.region, localId) : await buscarLocal(localId);
    if (MAQUINA && local.region !== MAQUINA) throw new ErrorValidacion("Una máquina no puede escribir pedidos en el fragmento de otra región");
    if (modalidad === "domicilio" ? !local.delivery : !local.pickup) throw new ErrorValidacion("El local no atiende esa modalidad");
    const region = local.region;
    const nodo = await pool(region);

    // Recalcular precios y validar submenús con la réplica del catálogo del nodo destino
    const detalle: { productoId: number; nombre: string; cantidad: number; unitario: number; opciones: { preguntaId: number; respuestaId: number; pregunta: string; respuesta: string; cantidad: number; precio: number }[] }[] = [];
    for (const l of lineas) {
      const cantidad = Number(l.cantidad);
      if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 50) throw new ErrorValidacion("Cantidad inválida");
      const p = await leerProducto(nodo, Number(l.productoId), catalogoId);
      if (!p) throw new ErrorValidacion(`Producto ${l.productoId} no disponible en este catálogo`);
      const elegidas = (l.opciones ?? []).map((o) => ({ ...o, cantidad: Number(o.cantidad ?? 1) }));
      const opciones: (typeof detalle)[number]["opciones"] = [];
      for (const q of p.preguntas) {
        const deEsta = elegidas.filter((o) => Number(o.preguntaId) === q.preguntaId);
        const total = deEsta.reduce((s, o) => s + o.cantidad, 0);
        if (total < q.minimo || total > q.maximo) throw new ErrorValidacion(`"${p.nombre}": en "${q.nombre}" elige entre ${q.minimo} y ${q.maximo}`);
        for (const o of deEsta) {
          const a = q.respuestas.find((x) => x.respuestaId === Number(o.respuestaId));
          if (!a || !Number.isInteger(o.cantidad) || o.cantidad < 1) throw new ErrorValidacion(`Opción inválida en "${q.nombre}"`);
          opciones.push({ preguntaId: q.preguntaId, respuestaId: a.respuestaId, pregunta: q.nombre, respuesta: a.nombre, cantidad: o.cantidad, precio: a.precio });
        }
      }
      if (elegidas.some((o) => !p.preguntas.some((q) => q.preguntaId === Number(o.preguntaId)))) throw new ErrorValidacion(`"${p.nombre}" tiene opciones que no le pertenecen`);
      const unitario = r2(p.precio + opciones.reduce((s, o) => s + o.precio * o.cantidad, 0));
      detalle.push({ productoId: p.productoId, nombre: p.nombre, cantidad, unitario, opciones });
    }
    const subtotal = r2(detalle.reduce((s, d) => s + d.unitario * d.cantidad, 0));
    const envio = modalidad === "domicilio" ? ENVIO_DOMICILIO : 0;
    let descuento = 0;
    let cuponCodigo: string | null = null;
    if (typeof b.cupon === "string" && b.cupon.trim()) {
      const ev = await evaluarCupon(nodo, b.cupon, region, catalogoId, subtotal);
      if (!ev.ok) throw new ErrorValidacion(ev.error);
      descuento = ev.descuento;
      cuponCodigo = ev.cupon.codigo;
    }
    const total = r2(subtotal - descuento + envio);
    const iva = r2(total - total / 1.15);

    const tx = new sql.Transaction(nodo);
    await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    try {
      const prefijo = PREFIJO_REGION[region];
      const sig = await new sql.Request(tx).input("p", `${prefijo}-%`).query(`
        SELECT ISNULL(MAX(CAST(SUBSTRING(pedidoId, 5, 20) AS int)), 0) + 1 AS n
        FROM dbo.Pedido WITH (UPDLOCK, HOLDLOCK) WHERE pedidoId LIKE @p`);
      const pedidoId = `${prefijo}-${String(sig.recordset[0].n).padStart(6, "0")}`;
      await new sql.Request(tx)
        .input("id", sql.NVarChar(24), pedidoId).input("region", sql.NVarChar(10), region).input("local", sql.Int, localId)
        .input("cat", sql.Int, catalogoId).input("usr", sql.Int, usuario?.usuarioId ?? null)
        .input("nom", sql.NVarChar(120), nombre.slice(0, 120))
        .input("mail", sql.NVarChar(160), String(b.cliente?.email ?? usuario?.email ?? "").slice(0, 160) || null)
        .input("tel", sql.NVarChar(30), String(b.cliente?.telefono ?? usuario?.telefono ?? "").slice(0, 30) || null)
        .input("mod", sql.NVarChar(12), modalidad).input("dir", sql.NVarChar(300), direccion?.slice(0, 300) ?? null)
        .input("notas", sql.NVarChar(300), String(b.notas ?? "").slice(0, 300) || null)
        .input("sub", sql.Decimal(10, 2), subtotal).input("iva", sql.Decimal(10, 2), iva)
        .input("env", sql.Decimal(10, 2), envio).input("tot", sql.Decimal(10, 2), total)
        .input("cup", sql.NVarChar(30), cuponCodigo).input("desc", sql.Decimal(10, 2), descuento)
        .input("maq", sql.NVarChar(10), maq?.maquinaId ?? null).input("cons", sql.NVarChar(10), consumo)
        .query(`INSERT INTO dbo.Pedido (pedidoId, region, localId, catalogoId, usuarioId, clienteNombre, clienteEmail, clienteTelefono, modalidad, direccion, notas, subtotal, iva, envio, total, cuponCodigo, descuento, maquinaId, consumo)
                VALUES (@id, @region, @local, @cat, @usr, @nom, @mail, @tel, @mod, @dir, @notas, @sub, @iva, @env, @tot, @cup, @desc, @maq, @cons)`);
      for (const [i, d] of detalle.entries()) {
        await new sql.Request(tx).input("id", pedidoId).input("l", sql.Int, i + 1).input("p", sql.Int, d.productoId)
          .input("n", sql.NVarChar(150), d.nombre).input("c", sql.Int, d.cantidad)
          .input("u", sql.Decimal(10, 2), d.unitario).input("t", sql.Decimal(10, 2), r2(d.unitario * d.cantidad))
          .query(`INSERT INTO dbo.PedidoDetalle (pedidoId, linea, productoId, nombreProducto, cantidad, precioUnitario, totalLinea) VALUES (@id, @l, @p, @n, @c, @u, @t)`);
        for (const [j, o] of d.opciones.entries()) {
          await new sql.Request(tx).input("id", pedidoId).input("l", sql.Int, i + 1).input("o", sql.Int, j + 1)
            .input("q", sql.Int, o.preguntaId).input("a", sql.Int, o.respuestaId)
            .input("nq", sql.NVarChar(200), o.pregunta).input("na", sql.NVarChar(200), o.respuesta)
            .input("c", sql.Int, o.cantidad).input("pr", sql.Decimal(10, 2), o.precio)
            .query(`INSERT INTO dbo.PedidoDetalleOpcion (pedidoId, linea, opcion, preguntaId, respuestaId, nombrePregunta, nombreRespuesta, cantidad, precio) VALUES (@id, @l, @o, @q, @a, @nq, @na, @c, @pr)`);
        }
      }
      // Pago simulado: tarjeta/transferencia se marcan pagadas; efectivo queda pendiente hasta la entrega
      const pagado = metodo !== "efectivo";
      await new sql.Request(tx).input("id", pedidoId).input("m", sql.NVarChar(16), metodo).input("t", sql.Decimal(10, 2), total)
        .input("e", sql.NVarChar(12), pagado ? "pagado" : "pendiente")
        .query(`INSERT INTO dbo.Pago (pedidoId, metodo, monto, estado, pagadoEn) VALUES (@id, @m, @t, @e, ${pagado ? "SYSUTCDATETIME()" : "NULL"})`);
      await tx.commit();
      // Copia inmediata a Main. Si Main no responde, la venta ya está guardada y queda pendiente de consolidar.
      let enMain = false;
      try { await conTimeout(consolidarPedido(region, pedidoId), 5000); enMain = true; }
      catch (e) { console.warn(`[pedidos] ${pedidoId} pendiente de consolidar en Main: ${(e as Error).message}`); }
      res.status(201).json({ pedidoId, region, nodo: region, maquinaId: maq?.maquinaId ?? null, consumo, local: local.nombre, subtotal, descuento, cupon: cuponCodigo, iva, envio, total, enMain });
    } catch (e) {
      await tx.rollback().catch(() => {});
      throw e;
    }
  } catch (e) {
    if (e instanceof ErrorValidacion) return res.status(400).json({ error: e.message });
    console.error("[pedidos]", e);
    res.status(503).json({ error: `No se pudo registrar el pedido: ${(e as Error).message}` });
  }
}

const SQL_PEDIDO = `
  SELECT p.*, l.nombre AS localNombre, pg.metodo AS metodoPago, pg.estado AS estadoPago
  FROM dbo.Pedido p JOIN dbo.Local l ON l.localId = p.localId LEFT JOIN dbo.Pago pg ON pg.pedidoId = p.pedidoId
  WHERE p.pedidoId = @id;
  SELECT * FROM dbo.PedidoDetalle WHERE pedidoId = @id ORDER BY linea;
  SELECT * FROM dbo.PedidoDetalleOpcion WHERE pedidoId = @id ORDER BY linea, opcion;`;

/** El prefijo del id indica el fragmento: se consulta directamente ese nodo. */
export async function verPedido(req: Request, res: Response) {
  const id = String(req.params.id);
  const region = (Object.entries(PREFIJO_REGION).find(([, p]) => id.startsWith(`${p}-`))?.[0]);
  if (!esRegion(region)) return res.status(404).json({ error: "Pedido no encontrado" });
  const r = await (await pool(region)).request().input("id", sql.NVarChar(24), id).query(SQL_PEDIDO);
  const [cab, det, ops] = r.recordsets as unknown as [any[], any[], any[]];
  if (!cab[0]) return res.status(404).json({ error: "Pedido no encontrado" });
  const u = usuarioDe(req);
  if (cab[0].usuarioId && (!u || (u.usuarioId !== cab[0].usuarioId && u.rol !== "admin"))) return res.status(403).json({ error: "Este pedido pertenece a otra cuenta" });
  // ¿Ya llegó a Main? (null = Main no responde)
  let enMain: boolean | null = null;
  try {
    const m = await conTimeout((await pool("main")).request().input("id", sql.NVarChar(24), id).query(`SELECT 1 AS x FROM dbo.Pedido WHERE pedidoId = @id`), 3000);
    enMain = m.recordset.length > 0;
  } catch { /* Main caído */ }
  res.json({ ...cab[0], nodo: region, enMain, lineas: det.map((d) => ({ ...d, opciones: ops.filter((o) => o.linea === d.linea) })) });
}

/** Consulta distribuida: los pedidos del usuario están repartidos en los 3 fragmentos. */
export async function misPedidos(req: Request, res: Response) {
  const u = usuarioDe(req);
  if (!u) return res.status(401).json({ error: "Inicia sesión" });
  const rs = await Promise.allSettled(REGIONS.map(async (region) => {
    const r = await (await pool(region)).request().input("u", sql.Int, u.usuarioId).query(`
      SELECT p.pedidoId, p.region, p.modalidad, p.total, p.estado, p.creadoEn, l.nombre AS localNombre,
             (SELECT SUM(cantidad) FROM dbo.PedidoDetalle d WHERE d.pedidoId = p.pedidoId) AS items
      FROM dbo.Pedido p JOIN dbo.Local l ON l.localId = p.localId WHERE p.usuarioId = @u`);
    return r.recordset;
  }));
  const pedidos = rs.flatMap((x) => (x.status === "fulfilled" ? x.value : [])).sort((a, b) => +new Date(b.creadoEn) - +new Date(a.creadoEn));
  const caidos = REGIONS.filter((_, i) => rs[i].status === "rejected");
  res.json({ pedidos, nodosNoDisponibles: caidos });
}
