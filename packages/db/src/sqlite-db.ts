import type { ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite";
import type { SQLJsDatabase } from "drizzle-orm/sql-js";
import type * as schema from "./schema-sqlite.js";

/** Drizzle SQLite client used by Expo (mobile) and sql.js (web). */
export type LedgerSqliteDb =
  | ExpoSQLiteDatabase<typeof schema>
  | SQLJsDatabase<typeof schema>;
