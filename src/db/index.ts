import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __arenaNextJsPostgresqlDb?: NodePgDatabase;
};

function getDatabaseUrl() {
  const databaseUrl =
    process.env.DATABASE_URL ??
    (process.env.NODE_ENV === "production"
      ? undefined
      : "postgresql://postgres:postgres@127.0.0.1:5432/app_db");

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  return databaseUrl;
}

function getOrCreatePool(): Pool {
  if (!globalForDb.__arenaNextJsPostgresqlPool) {
    const connectionString = getDatabaseUrl();
    const useSsl =
      process.env.DATABASE_SSL === "true" ||
      /[?&]sslmode=require\b/i.test(connectionString);
    globalForDb.__arenaNextJsPostgresqlPool = new Pool({
      connectionString,
      ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    });
  }
  return globalForDb.__arenaNextJsPostgresqlPool;
}

function getOrCreateDb(): NodePgDatabase {
  if (!globalForDb.__arenaNextJsPostgresqlDb) {
    globalForDb.__arenaNextJsPostgresqlDb = drizzle(getOrCreatePool());
  }
  return globalForDb.__arenaNextJsPostgresqlDb;
}

export const pool = new Proxy({} as Pool, {
  get(_target, prop) {
    if (prop === "then") return undefined;
    const instance = getOrCreatePool();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export const db = new Proxy({} as NodePgDatabase, {
  get(_target, prop) {
    if (prop === "then") return undefined;
    const instance = getOrCreateDb();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
