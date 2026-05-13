import { SQLITE_BOOTSTRAP_DDL } from "@ledger/db/bootstrap-sqlite";
import * as schema from "@ledger/db/schema-sqlite";
import { seedDefaultCategories } from "@ledger/db/seed-defaults";
import type { LedgerSqliteDb } from "@ledger/db/sqlite-db";
import type { Database } from "sql.js";
import { loadSqliteSnapshot } from "./idb-ledger.js";

export type LedgerSqlJsHandle = {
  drizzleDb: LedgerSqliteDb;
  sqlJsDb: Database;
};

export async function openLedgerSqlJs(): Promise<LedgerSqlJsHandle> {
  const [{ default: initSqlJs }, { drizzle }, wasmModule] = await Promise.all([
    import("sql.js"),
    import("drizzle-orm/sql-js"),
    import("sql.js/dist/sql-wasm.wasm?url"),
  ]);
  const wasmUrl = wasmModule.default;

  const SQL = await initSqlJs({
    locateFile: (file) => (file.endsWith(".wasm") ? wasmUrl : file),
  });

  const existing = await loadSqliteSnapshot();
  const sqlJsDb = existing ? new SQL.Database(existing) : new SQL.Database();
  sqlJsDb.run(SQLITE_BOOTSTRAP_DDL);

  const drizzleDb = drizzle(sqlJsDb, { schema }) as unknown as LedgerSqliteDb;
  await seedDefaultCategories(drizzleDb);

  return { drizzleDb, sqlJsDb };
}
