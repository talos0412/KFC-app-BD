import "dotenv/config";
import sql from "mssql";

export type DbRegion = "costa" | "sierra" | "oriente";
export type DbNode = DbRegion | "main";
export type DbRegionFilter = DbRegion | "todas";

export type DbCategory = {
  slug: string;
  name: string;
  image: string;
};

export type DbProduct = {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  category: string;
  image: string;
  kind: "combo" | "box" | "chicken" | "burger" | "snack" | "salad" | "plain";
  verified: boolean;
  region: DbRegion;
};

const REGION_LIST: DbRegion[] = ["costa", "sierra", "oriente"];

function configFor(node: DbNode): sql.config {
  const prefix = node.toUpperCase();
  const rawServer = process.env[`${prefix}_SQL_SERVER`]?.trim();
  const user = process.env[`${prefix}_SQL_USER`]?.trim();
  const password = process.env[`${prefix}_SQL_PASSWORD`];
  const database = process.env[`${prefix}_SQL_DATABASE`]?.trim();

  if (!rawServer || !user || !password || !database) {
    throw new Error(`Faltan variables de entorno ${prefix}_SQL_* para el nodo "${node}"`);
  }

  // Soporta formatos "host,1433" y "host\INSTANCIA" usados en SSMS
  const [hostAndInstance, portStr] = rawServer.split(",");
  const [host, instanceName] = hostAndInstance.split("\\");
  const parsedPort = portStr ? Number(portStr.trim()) : undefined;

  return {
    server: host.trim(),
    ...(parsedPort ? { port: parsedPort } : instanceName ? {} : { port: 1433 }),
    user,
    password,
    database,
    options: {
      ...(instanceName ? { instanceName: instanceName.trim() } : {}),
      encrypt: true,
      trustServerCertificate: process.env.SQL_TRUST_CERT !== "false",
    },
  };
}

const pools: Partial<Record<DbNode, Promise<sql.ConnectionPool>>> = {};

/** Returns a cached connection pool for the given node. */
export function getPool(node: DbNode): Promise<sql.ConnectionPool> {
  if (!pools[node]) {
    const pool = new sql.ConnectionPool(configFor(node));
    pools[node] = pool.connect().catch((err: unknown) => {
      delete pools[node];
      throw err;
    });
  }
  return pools[node]!;
}

async function queryRegionProducts(region: DbRegion): Promise<DbProduct[]> {
  const pool = await getPool(region);
  const result = await pool.request().query(`
    SELECT id, name, description, priceCents, category, imageUrl, kind, verified, region
    FROM dbo.Products
    ORDER BY id
  `);
  return result.recordset.map((r: Record<string, unknown>) => ({
    id: String(r.id),
    name: String(r.name),
    description: String(r.description ?? ""),
    priceCents: Number(r.priceCents),
    category: String(r.category),
    image: String(r.imageUrl),
    kind: r.kind as DbProduct["kind"],
    verified: Boolean(r.verified),
    region: (r.region as DbRegion) || region,
  }));
}

async function queryRegionCategories(region: DbRegion): Promise<DbCategory[]> {
  const pool = await getPool(region);
  const result = await pool.request().query(`
    SELECT slug, name, imageUrl
    FROM dbo.Categories
    ORDER BY name
  `);
  return result.recordset.map((r: Record<string, unknown>) => ({
    slug: String(r.slug),
    name: String(r.name),
    image: String(r.imageUrl),
  }));
}

/**
 * Fetches products from the requested region's SQL Server pool,
 * or queries all 3 regional pools in parallel when region is 'todas'.
 */
export async function getProducts(region: DbRegionFilter = "todas"): Promise<DbProduct[]> {
  if (region !== "todas") {
    return queryRegionProducts(region);
  }
  const results = await Promise.all(REGION_LIST.map((r) => queryRegionProducts(r)));
  return results.flat();
}

/**
 * Fetches categories from the requested region's SQL Server pool,
 * or queries all 3 regional pools in parallel when region is 'todas'.
 */
export async function getCategories(region: DbRegionFilter = "todas"): Promise<DbCategory[]> {
  if (region !== "todas") {
    return queryRegionCategories(region);
  }
  const results = await Promise.all(REGION_LIST.map((r) => queryRegionCategories(r)));
  const seen = new Map<string, DbCategory>();
  for (const list of results) {
    for (const cat of list) {
      if (!seen.has(cat.slug)) seen.set(cat.slug, cat);
    }
  }
  return Array.from(seen.values());
}

export type PaymentMethod = "efectivo" | "tarjeta" | "transferencia";

export type NewOrderPayload = {
  id: string;
  region: DbRegion;
  storeId: string | null;
  method: "delivery" | "pickup";
  locationLabel: string;
  nickname: string;
  notes: string;
  couponCode: string | null;
  subtotalCents: number;
  discountCents: number;
  deliveryCents: number;
  totalCents: number;
  paymentMethod: PaymentMethod;
  lines: {
    productId: string;
    name: string;
    quantity: number;
    unitCents: number;
    options: { group: string; label: string }[];
  }[];
};

/** Persists an order, its items, and its payment in the corresponding regional SQL Server pool. */
export async function saveOrder(payload: NewOrderPayload): Promise<{ id: string; region: DbRegion }> {
  const pool = await getPool(payload.region);
  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    await new sql.Request(tx)
      .input("id", sql.NVarChar(32), payload.id)
      .input("region", sql.NVarChar(16), payload.region)
      .input("storeId", sql.NVarChar(64), payload.storeId)
      .input("method", sql.NVarChar(16), payload.method)
      .input("locationLabel", sql.NVarChar(256), payload.locationLabel)
      .input("nickname", sql.NVarChar(64), payload.nickname)
      .input("notes", sql.NVarChar(256), payload.notes)
      .input("couponCode", sql.NVarChar(32), payload.couponCode)
      .input("subtotalCents", sql.Int, payload.subtotalCents)
      .input("discountCents", sql.Int, payload.discountCents)
      .input("deliveryCents", sql.Int, payload.deliveryCents)
      .input("totalCents", sql.Int, payload.totalCents)
      .query(
        `INSERT INTO dbo.Orders (id, region, storeId, method, locationLabel, nickname, notes, couponCode, subtotalCents, discountCents, deliveryCents, totalCents)
         VALUES (@id, @region, @storeId, @method, @locationLabel, @nickname, @notes, @couponCode, @subtotalCents, @discountCents, @deliveryCents, @totalCents)`,
      );

    for (const line of payload.lines) {
      await new sql.Request(tx)
        .input("orderId", sql.NVarChar(32), payload.id)
        .input("productId", sql.NVarChar(64), line.productId)
        .input("productName", sql.NVarChar(128), line.name)
        .input("quantity", sql.Int, line.quantity)
        .input("unitCents", sql.Int, line.unitCents)
        .input("optionsJson", sql.NVarChar(sql.MAX), JSON.stringify(line.options ?? []))
        .query(
          `INSERT INTO dbo.OrderItems (orderId, productId, productName, quantity, unitCents, optionsJson)
           VALUES (@orderId, @productId, @productName, @quantity, @unitCents, @optionsJson)`,
        );
    }

    await new sql.Request(tx)
      .input("orderId", sql.NVarChar(32), payload.id)
      .input("paymentMethod", sql.NVarChar(32), payload.paymentMethod)
      .input("amountCents", sql.Int, payload.totalCents)
      .query(
        `INSERT INTO dbo.Payments (orderId, paymentMethod, amountCents, status)
         VALUES (@orderId, @paymentMethod, @amountCents, N'pagado')`,
      );

    await tx.commit();
    return { id: payload.id, region: payload.region };
  } catch (err) {
    await tx.rollback().catch(() => {});
    throw err;
  }
}

export type NodeSummary = {
  node: DbNode;
  ok: boolean;
  productsCount: number;
  ordersCount: number;
  error?: string;
};

/** Checks product and order counts across Costa, Sierra, Oriente, and Main in parallel. */
export async function getAdminSummary(): Promise<NodeSummary[]> {
  const nodes: DbNode[] = ["costa", "sierra", "oriente", "main"];
  return Promise.all(
    nodes.map(async (node): Promise<NodeSummary> => {
      try {
        const pool = await getPool(node);
        const res = await pool
          .request()
          .query(
            "SELECT (SELECT COUNT(*) FROM dbo.Products) AS productsCount, (SELECT COUNT(*) FROM dbo.Orders) AS ordersCount",
          );
        const row = res.recordset[0] as Record<string, unknown> | undefined;
        return {
          node,
          ok: true,
          productsCount: Number(row?.productsCount ?? 0),
          ordersCount: Number(row?.ordersCount ?? 0),
        };
      } catch (err) {
        return {
          node,
          ok: false,
          productsCount: 0,
          ordersCount: 0,
          error: err instanceof Error ? err.message : "Error de conexión",
        };
      }
    }),
  );
}

/**
 * Consolidates Categories, Products, Stores, Orders, OrderItems, and Payments from
 * Costa, Sierra, and Oriente into the central Main database.
 */
export async function syncToMain(): Promise<{ syncedAt: string; categoriesCount: number; productsCount: number; ordersCount: number }> {
  const [categories, products, regionData] = await Promise.all([
    getCategories("todas"),
    getProducts("todas"),
    Promise.all(
      REGION_LIST.map(async (r) => {
        const pool = await getPool(r);
        const [stores, orders, items, payments] = await Promise.all([
          pool.request().query("SELECT id, name, region, note, hours FROM dbo.Stores"),
          pool.request().query("SELECT id, region, storeId, method, locationLabel, nickname, notes, couponCode, subtotalCents, discountCents, deliveryCents, totalCents, createdAt FROM dbo.Orders"),
          pool.request().query("SELECT orderId, productId, productName, quantity, unitCents, optionsJson FROM dbo.OrderItems"),
          pool.request().query("SELECT orderId, paymentMethod, amountCents, status, paidAt FROM dbo.Payments"),
        ]);
        return {
          stores: stores.recordset as Record<string, unknown>[],
          orders: orders.recordset as Record<string, unknown>[],
          items: items.recordset as Record<string, unknown>[],
          payments: payments.recordset as Record<string, unknown>[],
        };
      }),
    ),
  ]);

  const allStores = regionData.flatMap((d) => d.stores);
  const allOrders = regionData.flatMap((d) => d.orders);
  const allItems = regionData.flatMap((d) => d.items);
  const allPayments = regionData.flatMap((d) => d.payments);

  const mainPool = await getPool("main");
  const tx = new sql.Transaction(mainPool);
  await tx.begin();
  try {
    await new sql.Request(tx).query(
      "DELETE FROM dbo.Payments; DELETE FROM dbo.OrderItems; DELETE FROM dbo.Orders; DELETE FROM dbo.Stores; DELETE FROM dbo.Products; DELETE FROM dbo.Categories;",
    );

    for (const c of categories) {
      await new sql.Request(tx)
        .input("slug", sql.NVarChar(64), c.slug)
        .input("name", sql.NVarChar(128), c.name)
        .input("imageUrl", sql.NVarChar(256), c.image)
        .query("INSERT INTO dbo.Categories (slug, name, imageUrl) VALUES (@slug, @name, @imageUrl)");
    }

    for (const p of products) {
      await new sql.Request(tx)
        .input("id", sql.NVarChar(64), p.id)
        .input("name", sql.NVarChar(128), p.name)
        .input("description", sql.NVarChar(512), p.description)
        .input("priceCents", sql.Int, p.priceCents)
        .input("category", sql.NVarChar(64), p.category)
        .input("imageUrl", sql.NVarChar(256), p.image)
        .input("kind", sql.NVarChar(32), p.kind)
        .input("verified", sql.Bit, p.verified ? 1 : 0)
        .input("region", sql.NVarChar(16), p.region)
        .query(
          "INSERT INTO dbo.Products (id, name, description, priceCents, category, imageUrl, kind, verified, region) VALUES (@id, @name, @description, @priceCents, @category, @imageUrl, @kind, @verified, @region)",
        );
    }

    for (const s of allStores) {
      await new sql.Request(tx)
        .input("id", sql.NVarChar(64), String(s.id))
        .input("name", sql.NVarChar(128), String(s.name))
        .input("region", sql.NVarChar(16), String(s.region))
        .input("note", sql.NVarChar(256), String(s.note ?? ""))
        .input("hours", sql.NVarChar(128), String(s.hours ?? ""))
        .query("INSERT INTO dbo.Stores (id, name, region, note, hours) VALUES (@id, @name, @region, @note, @hours)");
    }

    for (const o of allOrders) {
      await new sql.Request(tx)
        .input("id", sql.NVarChar(32), String(o.id))
        .input("region", sql.NVarChar(16), String(o.region))
        .input("storeId", sql.NVarChar(64), o.storeId ? String(o.storeId) : null)
        .input("method", sql.NVarChar(16), String(o.method))
        .input("locationLabel", sql.NVarChar(256), String(o.locationLabel))
        .input("nickname", sql.NVarChar(64), String(o.nickname))
        .input("notes", sql.NVarChar(256), String(o.notes ?? ""))
        .input("couponCode", sql.NVarChar(32), o.couponCode ? String(o.couponCode) : null)
        .input("subtotalCents", sql.Int, Number(o.subtotalCents))
        .input("discountCents", sql.Int, Number(o.discountCents))
        .input("deliveryCents", sql.Int, Number(o.deliveryCents))
        .input("totalCents", sql.Int, Number(o.totalCents))
        .query(
          `INSERT INTO dbo.Orders (id, region, storeId, method, locationLabel, nickname, notes, couponCode, subtotalCents, discountCents, deliveryCents, totalCents)
           VALUES (@id, @region, @storeId, @method, @locationLabel, @nickname, @notes, @couponCode, @subtotalCents, @discountCents, @deliveryCents, @totalCents)`,
        );
    }

    for (const item of allItems) {
      await new sql.Request(tx)
        .input("orderId", sql.NVarChar(32), String(item.orderId))
        .input("productId", sql.NVarChar(64), String(item.productId))
        .input("productName", sql.NVarChar(128), String(item.productName))
        .input("quantity", sql.Int, Number(item.quantity))
        .input("unitCents", sql.Int, Number(item.unitCents))
        .input("optionsJson", sql.NVarChar(sql.MAX), item.optionsJson ? String(item.optionsJson) : null)
        .query(
          `INSERT INTO dbo.OrderItems (orderId, productId, productName, quantity, unitCents, optionsJson)
           VALUES (@orderId, @productId, @productName, @quantity, @unitCents, @optionsJson)`,
        );
    }

    for (const pay of allPayments) {
      await new sql.Request(tx)
        .input("orderId", sql.NVarChar(32), String(pay.orderId))
        .input("paymentMethod", sql.NVarChar(32), String(pay.paymentMethod))
        .input("amountCents", sql.Int, Number(pay.amountCents))
        .input("status", sql.NVarChar(24), String(pay.status ?? "pagado"))
        .query(
          `INSERT INTO dbo.Payments (orderId, paymentMethod, amountCents, status)
           VALUES (@orderId, @paymentMethod, @amountCents, @status)`,
        );
    }

    await tx.commit();
    return {
      syncedAt: new Date().toISOString(),
      categoriesCount: categories.length,
      productsCount: products.length,
      ordersCount: allOrders.length,
    };
  } catch (err) {
    await tx.rollback().catch(() => {});
    throw err;
  }
}
