/**
 * API KFC Ecuador distribuida (Express). El navegador nunca habla con las BD: solo con esta API.
 *   npm run server   ->  http://127.0.0.1:3001   (Vite la expone en /api vía proxy)
 */
import "dotenv/config";
import express, { type NextFunction, type Request, type Response } from "express";
import { esRegion, pool } from "./db/nodos.ts";
import { buscar, catalogos, conFailover, cupones, locales, menu, producto } from "./catalogo.ts";
import { login, logout, registro, requiereAdmin, sesion, usuarioDe } from "./auth.ts";
import { ENVIO_DOMICILIO, crearPedido, evaluarCupon, misPedidos, verPedido } from "./pedidos.ts";
import { consolidarMain, ejecutarConsulta, listarConsultas, nodos, replicar } from "./admin.ts";
import { MAQUINA, estadoMaquinas, iniciarMaquina } from "./maquina.ts";

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));
app.use(sesion);

// Envuelve handlers async para que un error vaya al manejador central
const h = (fn: (req: Request, res: Response) => Promise<unknown> | unknown) =>
  (req: Request, res: Response, next: NextFunction) => Promise.resolve(fn(req, res)).catch(next);

const catalogoDe = (q: unknown) => (Number(q) === 3 ? 3 : 1);

// Raíz: la API solo sirve JSON bajo /api; aquí se describe qué hay para no devolver "Cannot GET /".
app.get("/", (_req, res) => res.json({
  servicio: "API KFC Ecuador distribuida",
  maquina: MAQUINA || "web",
  nota: "Esta es la API (backend). La interfaz es el kiosco en el puerto 417x.",
  rutas: ["/api/health", "/api/maquina", "/api/catalogos", "/api/menu", "/api/productos/:id", "/api/locales",
    "/api/buscar?q=", "/api/cupones", "/api/auth/yo", "/api/mis-pedidos", "/api/pedidos/:id"],
}));

app.get("/api/health", (_req, res) => res.json({ ok: true, maquina: MAQUINA }));

// ---------- Máquina de autoservicio (identidad + estado de las demás máquinas) ----------
app.get("/api/maquina", h(estadoMaquinas));

// ---------- Catálogo (réplica regional con failover a Main) ----------
app.get("/api/catalogos", h(async (req, res) => {
  const { datos, nodo } = await conFailover(req.query.region, catalogos);
  res.json({ nodo, catalogos: datos, envioDomicilio: ENVIO_DOMICILIO });
}));

app.get("/api/menu", h(async (req, res) => {
  const c = catalogoDe(req.query.catalogo);
  const { datos, nodo } = await conFailover(req.query.region, (p) => menu(p, c));
  res.json({ nodo, catalogoId: c, categorias: datos });
}));

app.get("/api/productos/:id", h(async (req, res) => {
  const c = catalogoDe(req.query.catalogo);
  const { datos, nodo } = await conFailover(req.query.region, (p) => producto(p, Number(req.params.id), c));
  if (!datos) return res.status(404).json({ error: "Producto no encontrado" });
  res.json({ nodo, catalogoId: c, producto: datos });
}));

app.get("/api/locales", h(async (req, res) => {
  const region = esRegion(req.query.region) ? req.query.region : undefined;
  // Sin región: Main tiene la unión de los fragmentos (si cae, la máquina responde con su propio fragmento).
  // Con región: se lee del propio nodo de esa región.
  if (!region) {
    try { return res.json({ nodo: "main", locales: await locales(await pool("main")) }); } catch { /* Main caído */ }
    const { datos, nodo } = await conFailover(undefined, (p) => locales(p, MAQUINA ?? undefined));
    return res.json({ nodo, locales: datos });
  }
  // Con región: su fragmento se lee de SU nodo (aunque quien pregunte sea otra máquina); si cae, de Main.
  for (const nodo of [region, "main"] as const) {
    try { return res.json({ nodo, locales: await locales(await pool(nodo), region) }); }
    catch (e) { console.warn(`[locales] nodo ${nodo} no disponible: ${(e as Error).message}`); }
  }
  res.status(503).json({ error: `Ni el nodo ${region} ni Main responden` });
}));

app.get("/api/buscar", h(async (req, res) => {
  const q = String(req.query.q ?? "").trim().slice(0, 60);
  if (q.length < 2) return res.json({ resultados: [] });
  const { datos, nodo } = await conFailover(req.query.region, (p) => buscar(p, q, catalogoDe(req.query.catalogo)));
  res.json({ nodo, resultados: datos });
}));

// ---------- Cupones (tabla replicada; se validan en el nodo de la región del local) ----------
app.get("/api/cupones", h(async (req, res) => {
  const region = esRegion(req.query.region) ? req.query.region : undefined;
  const c = req.query.catalogo ? catalogoDe(req.query.catalogo) : undefined;
  const { datos, nodo } = await conFailover(region, (p) => cupones(p, region, c));
  res.json({ nodo, cupones: datos });
}));

app.post("/api/cupones/validar", h(async (req, res) => {
  const { codigo, region, catalogoId, subtotal } = req.body ?? {};
  if (typeof codigo !== "string" || !codigo.trim()) return res.status(400).json({ error: "Ingresa un código" });
  const reg = MAQUINA ?? region;
  if (!esRegion(reg)) return res.status(400).json({ error: "Elige primero tu local (la región define dónde se valida el cupón)" });
  const ev = await evaluarCupon(await pool(reg), codigo, reg, catalogoDe(catalogoId), Number(subtotal) || 0);
  if (!ev.ok) return res.status(400).json({ error: ev.error });
  res.json({ nodo: reg, cupon: ev.cupon, descuento: ev.descuento });
}));

// ---------- Usuarios (Main) ----------
app.post("/api/auth/registro", h(registro));
app.post("/api/auth/login", h(login));
app.post("/api/auth/logout", h(logout));
app.get("/api/auth/yo", (req, res) => res.json({ usuario: usuarioDe(req) }));

// ---------- Pedidos (fragmentados por región) ----------
app.post("/api/pedidos", h(crearPedido));
app.get("/api/pedidos/:id", h(verPedido));
app.get("/api/mis-pedidos", h(misPedidos));

// ---------- Administración ----------
app.get("/api/admin/nodos", requiereAdmin, h(nodos));
app.post("/api/admin/replicar-catalogo", requiereAdmin, h(replicar));
app.post("/api/admin/consolidar", requiereAdmin, h(consolidarMain));
app.get("/api/admin/consultas", requiereAdmin, listarConsultas);
app.get("/api/admin/consultas/:n", requiereAdmin, h(ejecutarConsulta));

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[api]", err);
  res.status(503).json({ error: `Servicio de datos no disponible: ${(err as Error).message}` });
});

const port = Number(process.env.PORT ?? 3001);
app.listen(port, "127.0.0.1", () => console.log(`API KFC ${MAQUINA ? `· máquina ${MAQUINA} ` : ""}en http://127.0.0.1:${port}`));
void iniciarMaquina();
