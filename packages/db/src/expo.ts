import { drizzle } from "drizzle-orm/expo-sqlite";
import * as schema from "./schema-sqlite.js";
import type { LedgerSqliteDb } from "./sqlite-db.js";

export type { LedgerSqliteDb } from "./sqlite-db.js";

export function createExpoDrizzle(sqlite: unknown): LedgerSqliteDb {
  return drizzle(sqlite as never, { schema }) as LedgerSqliteDb;
}

export { schema };
