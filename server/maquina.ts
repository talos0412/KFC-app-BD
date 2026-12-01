/**
 * Identidad de la MÁQUINA DE AUTOSERVICIO que ejecuta este backend (variable MAQUINA=sierra|costa|oriente).
 * Cada máquina tiene su propio backend y su propia BD: lee su configuración de SU nodo, opera aunque los demás
 * estén caídos y, cuando hay conectividad, consulta las BD (y APIs) de las otras máquinas.
 */
import type { Request, Response } from "express";
import sql from "mssql";
import { REGIONS, type Region, esRegion, pool } from "./db/nodos.ts";

export const MAQUINA: Region | null = esRegion(process.env.MAQUINA) ? process.env.MAQUINA : null;

export type MaquinaInfo = {
  maquinaId: string; nombre: string; region: Region; puertoApi: number;
  local: { localId: number; nombre: string; region: Region; direccion: string | null; horario: string | null; telefono: string | null; ciudad: string | null; provincia: string | null; delivery: boolean; pickup: boolean; latitud: number | null; longitud: number | null };
};

let info: MaquinaInfo | null = null;
export const maquinaActual = () => info;

const SQL_MAQ = `
  SELECT m.maquinaId, m.nombre, m.region, m.puertoApi, m.ultimaConexion,
         l.localId, l.nombre AS localNombre, l.direccion, l.horario, l.telefono, l.ciudad, l.provincia, l.delivery, l.pickup, l.latitud, l.longitud,
         (SELECT TOP 1 pedidoId FROM dbo.Pedido p WHERE p.maquinaId = m.maquinaId ORDER BY creadoEn DESC) AS ultimoPedido,
         (SELECT COUNT(*) FROM dbo.Pedido p WHERE p.maquinaId = m.maquinaId) AS pedidos
  FROM dbo.Maquina m JOIN dbo.Local l ON l.localId = m.localId WHERE m.region = @r`;

function aInfo(r: any): MaquinaInfo {
  return {
    maquinaId: r.maquinaId, nombre: r.nombre, region: r.region, puertoApi: r.puertoApi,
    local: { localId: r.localId, nombre: r.localNombre, region: r.region, direccion: r.direccion, horario: r.horario, telefono: r.telefono, ciudad: r.ciudad, provincia: r.provincia,
      delivery: !!r.delivery, pickup: !!r.pickup, latitud: r.latitud == null ? null : Number(r.latitud), longitud: r.longitud == null ? null : Number(r.longitud) },
  };
}

/** Carga la configuración desde la BD propia y deja un latido (ultimaConexion) cada 30 s. */
export async function iniciarMaquina() {
  if (!MAQUINA) return;
  const cargar = async () => {
    const p = await pool(MAQUINA);
    const r = await p.request().input("r", sql.NVarChar(10), MAQUINA).query(SQL_MAQ);
    if (!r.recordset[0]) throw new Error(`La BD de ${MAQUINA} no tiene una fila en dbo.Maquina (ejecuta sql/2_insercion.sql en ese nodo)`);
    info = aInfo(r.recordset[0]);
    await p.request().input("id", sql.NVarChar(10), info.maquinaId).query(`UPDATE dbo.Maquina SET ultimaConexion = SYSUTCDATETIME() WHERE maquinaId = @id`);
  };
  try { await cargar(); console.log(`Máquina ${info!.maquinaId} · local ${info!.local.nombre} · BD ${MAQUINA}`); }
  catch (e) { console.error("[maquina]", (e as Error).message); }
  setInterval(() => cargar().catch((e) => console.warn("[maquina] latido fallido:", (e as Error).message)), 30_000).unref();
}

const conTimeout = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error("tiempo de espera agotado")), ms))]);

/** GET /api/maquina — esta máquina + estado de las demás (su BD y su backend). */
export async function estadoMaquinas(_req: Request, res: Response) {
  const otras = await Promise.all(REGIONS.map(async (r) => {
    const t0 = Date.now();
    let bd: any = null, errorBd: string | null = null, api = false;
    try {
      const p = await conTimeout(pool(r), 8000);
      const x = await conTimeout(p.request().input("r", sql.NVarChar(10), r).query(SQL_MAQ), 8000);
      bd = x.recordset[0] ?? null;
    } catch (e) { errorBd = (e as Error).message; }
    const puerto = bd?.puertoApi ?? { sierra: 3001, costa: 3002, oriente: 3003 }[r];
    try { api = (await conTimeout(fetch(`http://127.0.0.1:${puerto}/api/health`), 1500)).ok; } catch { api = false; }
    return {
      region: r, maquinaId: bd?.maquinaId ?? null, nombre: bd?.nombre ?? null, local: bd?.localNombre ?? null, puertoApi: puerto,
      bdEnLinea: !!bd, apiEnLinea: api, ultimaConexion: bd?.ultimaConexion ?? null, pedidos: bd?.pedidos ?? null, ultimoPedido: bd?.ultimoPedido ?? null,
      ms: Date.now() - t0, error: errorBd, esEsta: r === MAQUINA,
    };
  }));
  res.json({ maquina: info, modoMaquina: !!MAQUINA, maquinas: otras });
}
