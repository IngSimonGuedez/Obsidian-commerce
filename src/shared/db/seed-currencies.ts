import { sql } from "drizzle-orm";
import type { DatabaseClient } from "@/shared/db/client";
import { currencies } from "@/shared/db/schema";
import { CURRENCY_CATALOG } from "@/shared/domain/money";

/**
 * Idempotently seeds all 9 approved LATAM and global currencies into PostgreSQL.
 */
export async function seedFoundationalCurrencies(db: DatabaseClient): Promise<number> {
  const rows = Object.values(CURRENCY_CATALOG).map((item) => ({
    code: item.code,
    name: item.name,
    symbol: item.symbol,
    minorUnits: item.minorUnits,
    isActive: true,
  }));

  await db
    .insert(currencies)
    .values(rows)
    .onConflictDoUpdate({
      target: currencies.code,
      set: {
        name: sql`excluded.name`,
        symbol: sql`excluded.symbol`,
        minorUnits: sql`excluded.minor_units`,
        isActive: sql`excluded.is_active`,
      },
    });

  return rows.length;
}
