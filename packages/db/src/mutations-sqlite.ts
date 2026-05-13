import { eq } from "drizzle-orm";
import * as schema from "./schema-sqlite.js";
import type { LedgerSqliteDb } from "./sqlite-db.js";

export async function deleteTransactionById(
  db: LedgerSqliteDb,
  id: string,
): Promise<void> {
  await db.delete(schema.transactions).where(eq(schema.transactions.id, id));
}

export async function updateTransactionById(
  db: LedgerSqliteDb,
  id: string,
  patch: {
    accountId: string;
    categoryId: string | null;
    type: "income" | "expense";
    amountMinor: number;
    occurredOn: string;
    note: string | null;
    updatedAt: string;
  },
): Promise<void> {
  await db
    .update(schema.transactions)
    .set(patch)
    .where(eq(schema.transactions.id, id));
}
