import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import {
  createPostgresConnection,
  type DatabaseClient,
} from "@/shared/db/client";
import * as schema from "@/shared/db/schema";
import { seedFoundationalCurrencies } from "@/shared/db/seed-currencies";

/**
 * Applies all versioned Drizzle SQL migration files sequentially onto a PGlite instance,
 * tracking executed files in `_obsidian_migrations` so restarts remain idempotent.
 */
export async function applySqlMigrationsToPglite(pg: PGlite): Promise<void> {
  await pg.exec(`
    CREATE TABLE IF NOT EXISTS _obsidian_migrations (
      filename VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const drizzleDir = path.resolve(process.cwd(), "drizzle");
  if (!fs.existsSync(drizzleDir)) return;

  const files = fs
    .readdirSync(drizzleDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const check = await pg.query<{ filename: string }>(
      "SELECT filename FROM _obsidian_migrations WHERE filename = $1",
      [file],
    );
    if (check.rows.length > 0) continue;

    const rawSql = fs.readFileSync(path.join(drizzleDir, file), "utf8");
    const statements = rawSql
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter(Boolean);

    for (const stmt of statements) {
      await pg.exec(stmt);
    }

    await pg.query("INSERT INTO _obsidian_migrations (filename) VALUES ($1)", [file]);
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __obsidianDbPromise: Promise<DatabaseClient> | undefined;
}

/**
 * Resolves the active PostgreSQL `DatabaseClient`.
 * - Uses `DATABASE_URL` (`postgres.js`) whenever configured.
 * - In local development without `DATABASE_URL`, automatically boots a persistent
 *   PostgreSQL 16 (`PGlite`) instance in `.local-pgdata/`, runs all SQL migrations,
 *   and seeds the 9 approved LATAM/global currencies.
 */
export async function getRuntimeDb(): Promise<DatabaseClient> {
  if (globalThis.__obsidianDbPromise) {
    return globalThis.__obsidianDbPromise;
  }

  globalThis.__obsidianDbPromise = (async () => {
    const externalUrl = process.env.DATABASE_URL?.trim();
    if (externalUrl) {
      const conn = createPostgresConnection(externalUrl);
      await seedFoundationalCurrencies(conn.db);
      return conn.db;
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("DATABASE_URL is strictly required in production.");
    }

    const dataDir = path.resolve(process.cwd(), ".local-pgdata");
    fs.mkdirSync(dataDir, { recursive: true });
    const pg = new PGlite(dataDir);
    await applySqlMigrationsToPglite(pg);

    const db = drizzlePglite(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);
    return db;
  })();

  return globalThis.__obsidianDbPromise;
}
