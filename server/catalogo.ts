/**
 * Lectura del catálogo REPLICADO. Se lee de la réplica de la región del local elegido;
 * si ese nodo no responde se usa Main (maestro) como respaldo (failover de lectura).
 */
import type sql from "mssql";
import { type NodeName, type Region, esRegion, pool } from "./db/nodos.ts";
import { MAQUINA } from "./maquina.ts";

export async function conFailover<T>(region: unknown, fn: (p: sql.ConnectionPool, nodo: NodeName) => Promise<T>): Promise<{ datos: T; nodo: NodeName }> {
  // Una máquina de autoservicio lee SIEMPRE de su propia BD (réplica local); Main solo si su nodo falla.
  if (MAQUINA) region = MAQUINA;
  const orden: NodeName[] = esRegion(region) ? [region, "main"] : ["main"];
  let ultimo: unknown;
  for (const nodo of orden) {
    try {
      return { datos: await fn(await pool(nodo), nodo), nodo };
    } catch (e) {
      ultimo = e;
      console.warn(`[catalogo] nodo ${nodo} no disponible: ${(e as Error).message}`);
    }
  }
  throw ultimo;
}

export async function catalogos(p: sql.ConnectionPool) {
  return (await p.request().query(`SELECT catalogoId, nombre, nombreVisible, modalidad FROM dbo.Catalogo ORDER BY catalogoId`)).recordset;
}

export async function menu(p: sql.ConnectionPool, catalogoId: number) {
  const r = await p.request().input("c", catalogoId).query(`
    SELECT cc.orden, c.categoriaId, c.nombre, c.slug, c.imagen
    FROM dbo.CatalogoCategoria cc JOIN dbo.Categoria c ON c.categoriaId = cc.categoriaId
    WHERE cc.catalogoId = @c AND c.visibleEnMenu = 1 ORDER BY cc.orden;

    SELECT cp.categoriaId, cp.orden, pr.productoId, pr.nombre, pr.slug, pr.descripcion, pr.imagen,
           pp.precio, pp.disponible,
           CAST(CASE WHEN EXISTS (SELECT 1 FROM dbo.Pregunta q WHERE q.productoId = pr.productoId AND q.catalogoId = @c) THEN 1 ELSE 0 END AS bit) AS tieneOpciones
    FROM dbo.CategoriaProducto cp
    JOIN dbo.Producto pr ON pr.productoId = cp.productoId AND pr.activo = 1
    JOIN dbo.PrecioProducto pp ON pp.productoId = pr.productoId AND pp.catalogoId = cp.catalogoId
    WHERE cp.catalogoId = @c ORDER BY cp.categoriaId, cp.orden;`);
  const [cats, prods] = r.recordsets as unknown as [any[], any[]];
  return cats.map((c) => ({ ...c, productos: prods.filter((x) => x.categoriaId === c.categoriaId).map(({ categoriaId: _c, orden: _o, ...x }) => ({ ...x, precio: Number(x.precio) })) }));
}

export type PreguntaDet = { preguntaId: number; respuestaPadreId: number | null; nombre: string; descripcion: string | null; minimo: number; maximo: number; posicion: number; respuestas: RespuestaDet[] };
export type RespuestaDet = { respuestaId: number; nombre: string; descripcion: string | null; tipo: string; precio: number; imagen: string | null; porDefecto: boolean; posicion: number };

export async function producto(p: sql.ConnectionPool, productoId: number, catalogoId: number) {
  const r = await p.request().input("p", productoId).input("c", catalogoId).query(`
    SELECT pr.productoId, pr.nombre, pr.slug, pr.descripcion, pr.imagen, pp.precio, pp.disponible, pp.ivaPct
    FROM dbo.Producto pr JOIN dbo.PrecioProducto pp ON pp.productoId = pr.productoId AND pp.catalogoId = @c
    WHERE pr.productoId = @p AND pr.activo = 1;
    SELECT preguntaId, respuestaPadreId, nombre, descripcion, minimo, maximo, posicion
    FROM dbo.Pregunta WHERE productoId = @p AND catalogoId = @c ORDER BY posicion, preguntaId;
    SELECT r.preguntaId, r.respuestaId, r.nombre, r.descripcion, r.tipo, r.precio, r.imagen, r.porDefecto, r.posicion
    FROM dbo.Respuesta r JOIN dbo.Pregunta q ON q.preguntaId = r.preguntaId
    WHERE q.productoId = @p AND q.catalogoId = @c ORDER BY r.preguntaId, r.posicion;`);
  const [prod, preg, resp] = r.recordsets as unknown as [any[], any[], any[]];
  if (!prod[0]) return null;
  const preguntas: PreguntaDet[] = preg.map((q) => ({
    ...q,
    respuestas: resp.filter((a) => a.preguntaId === q.preguntaId).map(({ preguntaId: _q, ...a }) => ({ ...a, precio: Number(a.precio) })),
  }));
  return { ...prod[0], precio: Number(prod[0].precio), ivaPct: Number(prod[0].ivaPct), preguntas };
}

/** Búsqueda del navbar sobre la réplica regional (sin distinguir mayúsculas ni tildes). */
export async function buscar(p: sql.ConnectionPool, texto: string, catalogoId: number) {
  return (await p.request().input("q", `%${texto.replace(/[%_[\]]/g, "")}%`).input("c", catalogoId).query(`
    SELECT TOP 8 pr.productoId, pr.nombre, pr.slug, pr.descripcion, pr.imagen, pp.precio
    FROM dbo.Producto pr JOIN dbo.PrecioProducto pp ON pp.productoId = pr.productoId AND pp.catalogoId = @c
    WHERE pr.activo = 1 AND EXISTS (SELECT 1 FROM dbo.CategoriaProducto cp JOIN dbo.Categoria k ON k.categoriaId = cp.categoriaId AND k.visibleEnMenu = 1
                                    WHERE cp.productoId = pr.productoId AND cp.catalogoId = @c)
      AND (pr.nombre COLLATE Latin1_General_CI_AI LIKE @q OR pr.descripcion COLLATE Latin1_General_CI_AI LIKE @q)
    ORDER BY CASE WHEN pr.nombre COLLATE Latin1_General_CI_AI LIKE @q THEN 0 ELSE 1 END, pr.nombre`)).recordset
    .map((x) => ({ ...x, precio: Number(x.precio) }));
}

/** Cupones vigentes de la tabla replicada Cupon (filtrados por región/catálogo si se indican). */
export async function cupones(p: sql.ConnectionPool, region?: string, catalogoId?: number) {
  const req = p.request();
  req.input("r", region ?? null).input("c", catalogoId ?? null);
  return (await req.query(`
    SELECT codigo, titulo, descripcion, tipo, valor, minimoCompra, region, catalogoId, imagen, desde, hasta
    FROM dbo.Cupon
    WHERE activo = 1 AND CAST(SYSUTCDATETIME() AS date) BETWEEN desde AND hasta
      AND (@r IS NULL OR region IS NULL OR region = @r) AND (@c IS NULL OR catalogoId IS NULL OR catalogoId = @c)
    ORDER BY codigo`)).recordset.map((x) => ({ ...x, valor: Number(x.valor), minimoCompra: Number(x.minimoCompra) }));
}

export async function locales(p: sql.ConnectionPool, region?: Region) {
  const req = p.request();
  if (region) req.input("r", region);
  return (await req.query(`SELECT localId, nombre, region, provincia, ciudad, direccion, telefono, latitud, longitud, horario, delivery, pickup
    FROM dbo.Local WHERE activo = 1 ${region ? "AND region = @r" : ""} ORDER BY region, ciudad, nombre`)).recordset
    .map((l) => ({ ...l, latitud: l.latitud == null ? null : Number(l.latitud), longitud: l.longitud == null ? null : Number(l.longitud) }));
}
