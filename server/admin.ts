/** Administración de la BD distribuida: estado de nodos, replicación, consolidación y las 10 consultas. */
import fs from "node:fs";
import path from "node:path";
import type { Request, Response } from "express";
import { NODES, REGIONS, esRegion, pool } from "./db/nodos.ts";
import { consolidar, replicarCatalogo } from "./db/replicacion.ts";

const TABLAS = ["Producto", "Pregunta", "Respuesta", "Local", "Pedido", "PedidoDetalle", "Pago"];

export async function nodos(_req: Request, res: Response) {
  const out = await Promise.all(NODES.map(async (node) => {
    const t0 = Date.now();
    try {
      const p = await pool(node);
      const r = await p.request().query(`
        SELECT @@SERVERNAME AS servidor, DB_NAME() AS bd, CAST(SERVERPROPERTY('Edition') AS nvarchar(80)) AS edicion,
        ${TABLAS.map((t) => `(SELECT COUNT(*) FROM dbo.${t}) AS ${t}`).join(", ")},
        (SELECT CAST(ISNULL(SUM(total), 0) AS decimal(12,2)) FROM dbo.Pedido) AS facturacion,
        (SELECT MAX(fecha) FROM dbo.SyncLog) AS ultimaSync`);
      return { nodo: node, ok: true, ms: Date.now() - t0, ...r.recordset[0], facturacion: Number(r.recordset[0].facturacion) };
    } catch (e) {
      return { nodo: node, ok: false, ms: Date.now() - t0, error: (e as Error).message };
    }
  }));
  res.json({ nodos: out });
}

const regionesDe = (q: unknown) => (esRegion(q) ? [q] : REGIONS);

export async function replicar(req: Request, res: Response) {
  res.json({ operacion: "replicar-catalogo", resultados: await replicarCatalogo(regionesDe(req.query.region)) });
}

export async function consolidarMain(req: Request, res: Response) {
  res.json({ operacion: "consolidar", resultados: await consolidar(regionesDe(req.query.region)) });
}

/** Lee sql/4_consultas_distribuidas.sql y separa las consultas por la marca "-- CONSULTA n:". */
function consultas(): { n: number; titulo: string; sql: string }[] {
  const txt = fs.readFileSync(path.join(process.cwd(), "sql", "4_consultas_distribuidas.sql"), "utf8");
  const partes = txt.split(/^-- CONSULTA (\d+): (.*)$/m);
  const out: { n: number; titulo: string; sql: string }[] = [];
  for (let i = 1; i < partes.length; i += 3) {
    out.push({ n: Number(partes[i]), titulo: partes[i + 1].trim(), sql: partes[i + 2].replace(/^\s*GO\s*$/gim, "").trim() });
  }
  return out;
}

export function listarConsultas(_req: Request, res: Response) {
  res.json({ consultas: consultas().map(({ n, titulo, sql }) => ({ n, titulo, sql })) });
}

/** Se ejecutan en el nodo Sierra (local) a través de los linked servers KFC_COSTA y KFC_ORIENTE. */
export async function ejecutarConsulta(req: Request, res: Response) {
  const c = consultas().find((x) => x.n === Number(req.params.n));
  if (!c) return res.status(404).json({ error: "Consulta no encontrada" });
  const t0 = Date.now();
  try {
    const r = await (await pool("sierra")).request().query(c.sql);
    res.json({ n: c.n, titulo: c.titulo, ms: Date.now() - t0, filas: r.recordset ?? [] });
  } catch (e) {
    res.status(500).json({ n: c.n, titulo: c.titulo, error: (e as Error).message });
  }
}
