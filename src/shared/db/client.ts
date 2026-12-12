import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import postgres from "postgres";
import * as schema from "@/shared/db/schema";

/**
 * Driver-agnostic PostgreSQL Drizzle database contract shared across
 * production TCP connections (`postgres.js`) and embedded test instances (`PGlite`).
 */
export type DatabaseClient = PgDatabase<PgQueryResultHKT, typeof schema>;

export interface ManagedPostgresConnection {
  readonly db: DatabaseClient;
  close: () => Promise<void>;
}

/**
 * Opens a pooled PostgreSQL connection for local Docker or cloud providers (Neon / Supabase).
 */
export function createPostgresConnection(
  connectionString: string,
  maxConnections = 10,
): ManagedPostgresConnection {
  const sql = postgres(connectionString, {
    max: maxConnections,
    prepare: false,
  });

  const db = drizzlePostgres(sql, { schema }) as unknown as DatabaseClient;

  return {
    db,
    close: async () => {
      await sql.end({ timeout: 5 });
    },
  };
}
