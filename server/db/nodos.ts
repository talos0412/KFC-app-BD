/**
 * Conexión a los 4 nodos SQL Server (Main, Sierra, Costa, Oriente).
 * Lee las variables <NODO>_SQL_* del archivo .env (nunca se suben a git) y mantiene un pool por nodo.
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import sql from "mssql";

export const NODES = ["main", "sierra", "costa", "oriente"] as const;
export type NodeName = (typeof NODES)[number];
export const REGIONS = ["sierra", "costa", "oriente"] as const;
export type Region = (typeof REGIONS)[number];

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "(local)", "."]);

export function nodeConfig(node: NodeName, database?: string): sql.config {
  const p = node.toUpperCase();
  const raw = process.env[`${p}_SQL_SERVER`]?.trim();
  const user = process.env[`${p}_SQL_USER`]?.trim();
  const password = process.env[`${p}_SQL_PASSWORD`];
  const db = database ?? process.env[`${p}_SQL_DATABASE`]?.trim();
  if (!raw || !user || !password || !db) throw new Error(`Faltan variables ${p}_SQL_* en .env`);
  const [hostInst, portStr] = raw.split(",");
  const [host, instanceName] = hostInst.split("\\");
  const local = LOCAL_HOSTS.has(host.trim().toLowerCase());
  const caFile = process.env[`${p}_SQL_CA_FILE`]?.trim();
  return {
    server: host.trim(),
    ...(portStr ? { port: Number(portStr) } : instanceName ? {} : { port: 1433 }),
    user,
    password,
    database: db,
    connectionTimeout: 60000,
    requestTimeout: 120000,
    pool: { max: 5, min: 0, idleTimeoutMillis: 30000 },
    options: {
      ...(instanceName ? { instanceName } : {}),
      encrypt: true,
      // Solo los nodos locales usan certificado autofirmado; Azure y RDS presentan uno válido.
      trustServerCertificate: local || process.env[`${p}_SQL_TRUST_CERT`] === "true",
      // RDS firma con su propia CA: se valida con el bundle oficial de AWS (certs/rds-global-bundle.pem).
      ...(caFile ? { cryptoCredentialsDetails: { ca: fs.readFileSync(path.resolve(caFile)) } } : {}),
    },
  };
}

/** Pools de conexión cacheados por nodo (usados por la API). */
const pools: Partial<Record<NodeName, Promise<sql.ConnectionPool>>> = {};

export function pool(node: NodeName): Promise<sql.ConnectionPool> {
  if (!pools[node]) {
    const p = new sql.ConnectionPool(nodeConfig(node));
    p.on("error", () => { delete pools[node]; });
    pools[node] = p.connect().catch((e: unknown) => { delete pools[node]; throw e; });
  }
  return pools[node]!;
}

export const PREFIJO_REGION: Record<Region, string> = { sierra: "SIE", costa: "COS", oriente: "ORI" };

export function esRegion(x: unknown): x is Region {
  return typeof x === "string" && (REGIONS as readonly string[]).includes(x);
}
