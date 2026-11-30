import "dotenv/config";
import express from "express";
import { getAdminSummary, getCategories, getProducts, saveOrder, syncToMain, type DbRegionFilter, type NewOrderPayload } from "../src/lib/db.ts";

const app = express();
app.use(express.json());
const port = Number(process.env.PORT ?? 3001);

const VALID_REGIONS = new Set<DbRegionFilter>(["costa", "sierra", "oriente", "todas"]);

function parseRegion(raw: unknown): DbRegionFilter {
  if (typeof raw === "string" && VALID_REGIONS.has(raw as DbRegionFilter)) {
    return raw as DbRegionFilter;
  }
  return "todas";
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/products", async (req, res) => {
  try {
    const region = parseRegion(req.query.region);
    const products = await getProducts(region);
    res.json({ region, products });
  } catch (err) {
    console.error("Error en /api/products:", err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Error al consultar productos" });
  }
});

app.get("/api/categories", async (req, res) => {
  try {
    const region = parseRegion(req.query.region);
    const categories = await getCategories(region);
    res.json({ region, categories });
  } catch (err) {
    console.error("Error en /api/categories:", err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Error al consultar categorías" });
  }
});

app.post("/api/orders", async (req, res) => {
  try {
    const body = req.body as Partial<NewOrderPayload>;
    if (!body || !body.id || !body.region || !Array.isArray(body.lines) || body.lines.length === 0) {
      res.status(400).json({ error: "Datos de pedido incompletos" });
      return;
    }
    const saved = await saveOrder(body as NewOrderPayload);
    res.status(201).json(saved);
  } catch (err) {
    console.error("Error en /api/orders:", err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Error al guardar el pedido" });
  }
});

app.get("/api/admin/summary", async (_req, res) => {
  try {
    const nodes = await getAdminSummary();
    res.json({ nodes });
  } catch (err) {
    console.error("Error en /api/admin/summary:", err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Error al verificar nodos" });
  }
});

app.post("/api/admin/sync-main", async (_req, res) => {
  try {
    const result = await syncToMain();
    res.json(result);
  } catch (err) {
    console.error("Error en /api/admin/sync-main:", err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Error al sincronizar con la base Main" });
  }
});

app.listen(port, "127.0.0.1", () => {
  console.log(`API KFC distribuida escuchando en http://127.0.0.1:${port}`);
});
