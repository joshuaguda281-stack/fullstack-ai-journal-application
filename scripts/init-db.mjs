import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  const envPath = path.join(process.cwd(), ".env");
  if (existsSync(envPath)) {
    for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (match && !process.env[match[1]]) {
        process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
      }
    }
  }
}

const databaseUrl =
  process.env.DATABASE_URL ??
  (process.env.NODE_ENV === "production"
    ? undefined
    : "postgresql://postgres:postgres@127.0.0.1:5433/app_db");

if (!databaseUrl) {
  console.error("DATABASE_URL is required to initialize the database.");
  process.exit(1);
}

const schemaPath = path.join(process.cwd(), "drizzle", "0000_init.sql");
const maxAttempts = Number(process.env.DB_INIT_RETRIES || 15);
const delayMs = Number(process.env.DB_INIT_RETRY_DELAY_MS || 1000);

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function init() {
  const sql = await readFile(schemaPath, "utf8");
  const useSsl =
    process.env.DATABASE_SSL === "true" ||
    /[?&]sslmode=require\b/i.test(databaseUrl);
  const pool = new Pool({
    connectionString: databaseUrl,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  try {
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        await pool.query(sql);
        console.log("Database schema is ready.");
        return;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (attempt === maxAttempts) {
          throw error;
        }
        console.warn(
          `Database not ready (attempt ${attempt}/${maxAttempts}): ${message}`,
        );
        await sleep(delayMs);
      }
    }
  } finally {
    await pool.end();
  }
}

init().catch((error) => {
  console.error("Database initialization failed:", error);
  process.exit(1);
});
