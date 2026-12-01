/**
 * Replicación y consolidación entre nodos (MERGE idempotente, sin borrados masivos).
 *  - replicarCatalogo(): Main (maestro) -> cada región. Catálogo completo + fragmento de Local de esa región.
 *  - consolidar():       cada región -> Main. Pedidos, detalle, opciones y pagos (upsert).
 * Cada destino se actualiza en UNA transacción: o se aplica todo o nada.
 */
import sql from "mssql";
import { REGIONS, type NodeName, type Region, pool } from "./nodos.ts";

type Fila = Record<string, unknown>;
type Spec = { tabla: string; claves: string[]; filtro?: (r: Region) => string };

/** Orden padre -> hijo (respeta FK). */
export const CATALOGO: Spec[] = [
  { tabla: "Catalogo", claves: ["catalogoId"] },
  { tabla: "Categoria", claves: ["categoriaId"] },
  { tabla: "CatalogoCategoria", claves: ["catalogoId", "categoriaId"] },
  { tabla: "Producto", claves: ["productoId"] },
  { tabla: "PrecioProducto", claves: ["productoId", "catalogoId"] },
  { tabla: "CategoriaProducto", claves: ["catalogoId", "categoriaId", "productoId"] },
  { tabla: "Pregunta", claves: ["preguntaId"] },
  { tabla: "Respuesta", claves: ["respuestaId"] },
  { tabla: "Local", claves: ["localId"], filtro: (r) => `region = N'${r}'` },
  { tabla: "Cupon", claves: ["codigo"] },
];

export const TRANSACCIONAL: Spec[] = [
  { tabla: "Maquina", claves: ["maquinaId"] },
  { tabla: "Pedido", claves: ["pedidoId"] },
  { tabla: "PedidoDetalle", claves: ["pedidoId", "linea"] },
  { tabla: "PedidoDetalleOpcion", claves: ["pedidoId", "linea", "opcion"] },
  { tabla: "Pago", claves: ["pedidoId"] },
];

const q = (s: string) => `[${s}]`;

/** INSERT multi-fila parametrizado en lotes (límite de 2100 parámetros de SQL Server). */
export async function insertarFilas(tx: sql.Transaction, tabla: string, filas: Fila[], columnas?: string[]): Promise<void> {
  if (!filas.length) return;
  const cols = columnas ?? Object.keys(filas[0]);
  const porLote = Math.max(1, Math.floor(2000 / cols.length));
  for (let i = 0; i < filas.length; i += porLote) {
    const lote = filas.slice(i, i + porLote);
    const req = new sql.Request(tx);
    const valores = lote.map((f, j) => `(${cols.map((c, k) => {
      const n = `p${j}_${k}`;
      const v = f[c];
      if (v === null || v === undefined) req.input(n, sql.NVarChar, null);
      else if (typeof v === "number" && !Number.isInteger(v)) req.input(n, sql.Decimal(18, 7), v);
      else if (typeof v === "number") req.input(n, sql.BigInt, v);
      else if (typeof v === "boolean") req.input(n, sql.Bit, v);
      else if (v instanceof Date) req.input(n, sql.DateTime2(3), v);
      else req.input(n, sql.NVarChar(sql.MAX), String(v));
      return `@${n}`;
    }).join(", ")})`);
    await req.query(`INSERT INTO ${tabla} (${cols.map(q).join(", ")}) VALUES ${valores.join(", ")}`);
  }
}

async function columnas(tx: sql.Transaction, tabla: string): Promise<string[]> {
  const r = await new sql.Request(tx).input("t", sql.NVarChar, `dbo.${tabla}`)
    .query(`SELECT name FROM sys.columns WHERE object_id = OBJECT_ID(@t) AND is_identity = 0 AND is_computed = 0 ORDER BY column_id`);
  return r.recordset.map((x) => x.name as string);
}

/** Sube las filas a #stg_<tabla> y hace MERGE (update si cambió, insert si falta). Devuelve filas afectadas. */
async function upsert(tx: sql.Transaction, spec: Spec, filas: Fila[]): Promise<number> {
  const cols = await columnas(tx, spec.tabla);
  const stg = `#stg_${spec.tabla}`;
  // .batch(): la #tabla debe crearse a nivel de sesión (query() usa sp_executesql y la destruiría al salir)
  await new sql.Request(tx).batch(`IF OBJECT_ID('tempdb..${stg}') IS NOT NULL DROP TABLE ${stg}; SELECT ${cols.map(q).join(", ")} INTO ${stg} FROM dbo.${q(spec.tabla)} WHERE 1 = 0;`);
  await insertarFilas(tx, stg, filas, cols);
  const on = spec.claves.map((k) => `t.${q(k)} = s.${q(k)}`).join(" AND ");
  const noClave = cols.filter((c) => !spec.claves.includes(c));
  const r = await new sql.Request(tx).query(`
    MERGE dbo.${q(spec.tabla)} AS t USING ${stg} AS s ON ${on}
    ${noClave.length ? `WHEN MATCHED AND EXISTS (SELECT ${noClave.map((c) => `s.${q(c)}`).join(", ")} EXCEPT SELECT ${noClave.map((c) => `t.${q(c)}`).join(", ")})
      THEN UPDATE SET ${noClave.map((c) => `t.${q(c)} = s.${q(c)}`).join(", ")}` : ""}
    WHEN NOT MATCHED BY TARGET THEN INSERT (${cols.map(q).join(", ")}) VALUES (${cols.map((c) => `s.${q(c)}`).join(", ")});
    SELECT @@ROWCOUNT AS n;`);
  return Number(r.recordset?.[0]?.n ?? 0);
}

/** Borra del destino lo que ya no existe en el origen (dentro del fragmento). */
async function borrarSobrantes(tx: sql.Transaction, spec: Spec, filtro?: string): Promise<number> {
  const on = spec.claves.map((k) => `t.${q(k)} = s.${q(k)}`).join(" AND ");
  const r = await new sql.Request(tx).query(`
    DELETE t FROM dbo.${q(spec.tabla)} t WHERE ${filtro ? `(${filtro.replace(/\bregion\b/g, "t.region")}) AND ` : ""}NOT EXISTS (SELECT 1 FROM #stg_${spec.tabla} s WHERE ${on});
    SELECT @@ROWCOUNT AS n;`);
  return Number(r.recordset?.[0]?.n ?? 0);
}

async function leer(node: NodeName, spec: Spec, filtro?: string): Promise<Fila[]> {
  const p = await pool(node);
  return (await p.request().query(`SELECT * FROM dbo.${q(spec.tabla)}${filtro ? ` WHERE ${filtro}` : ""}`)).recordset;
}

async function log(tx: sql.Transaction, operacion: string, origen: string, destino: string, tabla: string, filas: number) {
  await new sql.Request(tx).input("o", sql.NVarChar, operacion).input("or", sql.NVarChar, origen).input("d", sql.NVarChar, destino)
    .input("t", sql.NVarChar, tabla).input("f", sql.Int, filas)
    .query(`INSERT INTO dbo.SyncLog (operacion, origen, destino, tabla, filas) VALUES (@o, @or, @d, @t, @f)`);
}

/**
 * Copia UN pedido recién creado de su región a Main (pedido, detalle, opciones y pago) en una transacción.
 * Es la misma operación que consolidar(), limitada a ese pedido; si Main no responde, el pedido queda
 * pendiente en su región hasta la siguiente consolidación.
 */
export async function consolidarPedido(region: Region, pedidoId: string): Promise<void> {
  if (!/^(SIE|COS|ORI)-\d{6}$/.test(pedidoId)) throw new Error("Id de pedido inválido");
  const filtro = `pedidoId = N'${pedidoId}'`;   // formato validado arriba
  const specs = TRANSACCIONAL.filter((s) => s.tabla !== "Maquina");
  const datos: Record<string, Fila[]> = {};
  for (const s of specs) datos[s.tabla] = await leer(region, s, filtro);
  const tx = new sql.Transaction(await pool("main"));
  await tx.begin();
  try {
    let filas = 0;
    for (const s of specs) filas += await upsert(tx, s, datos[s.tabla]);
    await log(tx, "consolidar-pedido", region, "main", "Pedido", filas);
    await tx.commit();
  } catch (e) {
    await tx.rollback().catch(() => {});
    throw e;
  }
}

export type ResultadoSync = { nodo: string; ok: boolean; tablas: Record<string, { cambios: number; borrados?: number; filas: number }>; ms: number; error?: string };

/** Main -> regiones. */
export async function replicarCatalogo(regiones: readonly Region[] = REGIONS): Promise<ResultadoSync[]> {
  const origen: Record<string, Fila[]> = {};
  for (const s of CATALOGO) if (!s.filtro) origen[s.tabla] = await leer("main", s);
  return Promise.all(regiones.map(async (region): Promise<ResultadoSync> => {
    const t0 = Date.now();
    const out: ResultadoSync = { nodo: region, ok: false, tablas: {}, ms: 0 };
    let tx: sql.Transaction | null = null;
    try {
      const filasLocal = await leer("main", CATALOGO.find((s) => s.tabla === "Local")!, `region = N'${region}'`);
      tx = new sql.Transaction(await pool(region));
      await tx.begin();
      await new sql.Request(tx).query(`ALTER TABLE dbo.Pregunta NOCHECK CONSTRAINT FK_Pregunta_RespuestaPadre`);
      for (const s of CATALOGO) {
        const filas = s.filtro ? filasLocal : origen[s.tabla];
        out.tablas[s.tabla] = { cambios: await upsert(tx, s, filas), filas: filas.length };
      }
      for (const s of [...CATALOGO].reverse()) {
        const b = await borrarSobrantes(tx, s, s.filtro?.(region));
        out.tablas[s.tabla].borrados = b;
      }
      await new sql.Request(tx).query(`ALTER TABLE dbo.Pregunta WITH CHECK CHECK CONSTRAINT FK_Pregunta_RespuestaPadre`);
      for (const [t, v] of Object.entries(out.tablas)) await log(tx, "replicar-catalogo", "main", region, t, v.cambios + (v.borrados ?? 0));
      await tx.commit();
      out.ok = true;
    } catch (e) {
      out.error = (e as Error).message;
      if (tx) await tx.rollback().catch(() => {});
    }
    out.ms = Date.now() - t0;
    return out;
  }));
}

/** Regiones -> Main (consolidación incremental e idempotente). Un nodo caído no bloquea a los demás. */
export async function consolidar(regiones: readonly Region[] = REGIONS): Promise<ResultadoSync[]> {
  const res: ResultadoSync[] = [];
  for (const region of regiones) {
    const t0 = Date.now();
    const out: ResultadoSync = { nodo: region, ok: false, tablas: {}, ms: 0 };
    let tx: sql.Transaction | null = null;
    try {
      const datos: Record<string, Fila[]> = {};
      for (const s of TRANSACCIONAL) datos[s.tabla] = await leer(region, s);
      tx = new sql.Transaction(await pool("main"));
      await tx.begin();
      for (const s of TRANSACCIONAL) {
        out.tablas[s.tabla] = { cambios: await upsert(tx, s, datos[s.tabla]), filas: datos[s.tabla].length };
        await log(tx, "consolidar", region, "main", s.tabla, out.tablas[s.tabla].cambios);
      }
      await tx.commit();
      out.ok = true;
    } catch (e) {
      out.error = (e as Error).message;
      if (tx) await tx.rollback().catch(() => {});
    }
    out.ms = Date.now() - t0;
    res.push(out);
  }
  return res;
}
