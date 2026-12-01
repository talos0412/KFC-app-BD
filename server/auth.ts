/**
 * Autenticación real contra Main (servicio central de identidad).
 * - Claves con scrypt + sal aleatoria (node:crypto, sin dependencias).
 * - Sesión: token aleatorio en cookie httpOnly; en BD solo se guarda su SHA-256.
 */
import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import sql from "mssql";
import { pool } from "./db/nodos.ts";

const COOKIE = "kfc_sesion";
const DIAS_SESION = 7;

export type Usuario = { usuarioId: number; email: string; nombre: string; apellido: string; telefono: string | null; rol: "cliente" | "admin" };

export function hashClave(clave: string): string {
  const sal = crypto.randomBytes(16);
  const h = crypto.scryptSync(clave, sal, 64);
  return `scrypt$${sal.toString("hex")}$${h.toString("hex")}`;
}

function verificarClave(clave: string, guardado: string): boolean {
  const [alg, salHex, hHex] = guardado.split("$");
  if (alg !== "scrypt" || !salHex || !hHex) return false;
  const h = crypto.scryptSync(clave, Buffer.from(salHex, "hex"), 64);
  return crypto.timingSafeEqual(h, Buffer.from(hHex, "hex"));
}

const sha = (t: string) => crypto.createHash("sha256").update(t).digest("hex");

function leerCookie(req: Request): string | null {
  const c = req.headers.cookie ?? "";
  const m = c.split(";").map((x) => x.trim()).find((x) => x.startsWith(`${COOKIE}=`));
  return m ? decodeURIComponent(m.slice(COOKIE.length + 1)) : null;
}

async function crearSesion(res: Response, usuarioId: number) {
  const token = crypto.randomBytes(32).toString("hex");
  const p = await pool("main");
  await p.request().input("t", sql.Char(64), sha(token)).input("u", sql.Int, usuarioId).input("d", sql.Int, DIAS_SESION)
    .query(`INSERT INTO dbo.Sesion (token, usuarioId, expiraEn) VALUES (@t, @u, DATEADD(day, @d, SYSUTCDATETIME()))`);
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: false, maxAge: DIAS_SESION * 86400_000, path: "/" });
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function registro(req: Request, res: Response) {
  const { email, clave, nombre, apellido, telefono } = req.body ?? {};
  if (typeof email !== "string" || !EMAIL.test(email)) return res.status(400).json({ error: "Correo electrónico inválido" });
  if (typeof clave !== "string" || clave.length < 8) return res.status(400).json({ error: "La contraseña debe tener al menos 8 caracteres" });
  if (typeof nombre !== "string" || !nombre.trim() || typeof apellido !== "string" || !apellido.trim()) return res.status(400).json({ error: "Nombre y apellido son obligatorios" });
  const p = await pool("main");
  try {
    const r = await p.request()
      .input("e", sql.NVarChar(160), email.trim().toLowerCase()).input("h", sql.NVarChar(200), hashClave(clave))
      .input("n", sql.NVarChar(80), nombre.trim()).input("a", sql.NVarChar(80), apellido.trim())
      .input("t", sql.NVarChar(30), typeof telefono === "string" ? telefono.trim() || null : null)
      .query(`INSERT INTO dbo.Usuario (email, hashClave, nombre, apellido, telefono) OUTPUT inserted.usuarioId VALUES (@e, @h, @n, @a, @t)`);
    await crearSesion(res, r.recordset[0].usuarioId);
    res.status(201).json(await usuarioPorId(r.recordset[0].usuarioId));
  } catch (e) {
    if ((e as { number?: number }).number === 2627) return res.status(409).json({ error: "Ya existe una cuenta con ese correo" });
    throw e;
  }
}

export async function login(req: Request, res: Response) {
  const { email, clave } = req.body ?? {};
  if (typeof email !== "string" || typeof clave !== "string") return res.status(400).json({ error: "Datos incompletos" });
  const p = await pool("main");
  const r = await p.request().input("e", sql.NVarChar(160), email.trim().toLowerCase())
    .query(`SELECT usuarioId, hashClave FROM dbo.Usuario WHERE email = @e`);
  const u = r.recordset[0];
  if (!u || !verificarClave(clave, u.hashClave)) return res.status(401).json({ error: "Correo o contraseña incorrectos" });
  await crearSesion(res, u.usuarioId);
  res.json(await usuarioPorId(u.usuarioId));
}

export async function logout(req: Request, res: Response) {
  const t = leerCookie(req);
  if (t) await (await pool("main")).request().input("t", sql.Char(64), sha(t)).query(`DELETE FROM dbo.Sesion WHERE token = @t`);
  res.clearCookie(COOKIE, { path: "/" });
  res.json({ ok: true });
}

async function usuarioPorId(id: number): Promise<Usuario | null> {
  const r = await (await pool("main")).request().input("u", sql.Int, id)
    .query(`SELECT usuarioId, email, nombre, apellido, telefono, rol FROM dbo.Usuario WHERE usuarioId = @u`);
  return r.recordset[0] ?? null;
}

/** Adjunta req.usuario si hay sesión válida (no obliga a iniciar sesión). */
export async function sesion(req: Request, _res: Response, next: NextFunction) {
  const t = leerCookie(req);
  if (t) {
    try {
      const r = await (await pool("main")).request().input("t", sql.Char(64), sha(t)).query(`
        SELECT u.usuarioId, u.email, u.nombre, u.apellido, u.telefono, u.rol
        FROM dbo.Sesion s JOIN dbo.Usuario u ON u.usuarioId = s.usuarioId
        WHERE s.token = @t AND s.expiraEn > SYSUTCDATETIME()`);
      (req as Request & { usuario?: Usuario }).usuario = r.recordset[0];
    } catch (e) {
      console.warn("[auth] Main no disponible:", (e as Error).message);
    }
  }
  next();
}

export const usuarioDe = (req: Request) => (req as Request & { usuario?: Usuario }).usuario ?? null;

export function requiereAdmin(req: Request, res: Response, next: NextFunction) {
  const u = usuarioDe(req);
  if (!u) return res.status(401).json({ error: "Inicia sesión" });
  if (u.rol !== "admin") return res.status(403).json({ error: "Solo administradores" });
  next();
}
