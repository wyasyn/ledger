import { and, desc, eq, gte, lte } from "drizzle-orm";
import type { ParsedTransaction, ParsedTransfer } from "@ledger/domain";
import { minorAmount } from "@ledger/domain";
import type { LedgerSqliteDb } from "./sqlite-db.js";
import * as schema from "./schema-sqlite.js";

export type { LedgerSqliteDb } from "./sqlite-db.js";

function lastDayOfMonth(ym: string): string {
  const [ys, ms] = ym.split("-");
  const y = Number(ys);
  const m = Number(ms);
  const last = new Date(y, m, 0).getDate();
  return `${ys}-${ms}-${String(last).padStart(2, "0")}`;
}

export async function listTransactionsForMonth(
  db: LedgerSqliteDb,
  monthPrefix: string,
): Promise<ParsedTransaction[]> {
  const start = `${monthPrefix}-01`;
  const end = lastDayOfMonth(monthPrefix);
  const rows = await db
    .select()
    .from(schema.transactions)
    .where(
      and(
        gte(schema.transactions.occurredOn, start),
        lte(schema.transactions.occurredOn, end),
      ),
    )
    .orderBy(desc(schema.transactions.occurredOn), desc(schema.transactions.createdAt));

  return rows.map((r) => ({
    id: r.id,
    accountId: r.accountId,
    categoryId: r.categoryId,
    type: r.type,
    amountMinor: minorAmount(r.amountMinor),
    occurredOn: r.occurredOn,
    createdAt: r.createdAt,
    note: r.note,
  }));
}

export async function listAllTransactions(
  db: LedgerSqliteDb,
): Promise<ParsedTransaction[]> {
  const rows = await db
    .select()
    .from(schema.transactions)
    .orderBy(desc(schema.transactions.occurredOn), desc(schema.transactions.createdAt));
  return rows.map((r) => ({
    id: r.id,
    accountId: r.accountId,
    categoryId: r.categoryId,
    type: r.type,
    amountMinor: minorAmount(r.amountMinor),
    occurredOn: r.occurredOn,
    createdAt: r.createdAt,
    note: r.note,
  }));
}

export async function listAllTransfers(db: LedgerSqliteDb): Promise<ParsedTransfer[]> {
  const rows = await db
    .select()
    .from(schema.transfers)
    .orderBy(desc(schema.transfers.occurredOn), desc(schema.transfers.createdAt));
  return rows.map((r) => ({
    id: r.id,
    fromAccountId: r.fromAccountId,
    toAccountId: r.toAccountId,
    amountMinor: minorAmount(r.amountMinor),
    occurredOn: r.occurredOn,
    createdAt: r.createdAt,
  }));
}

export async function getTransactionById(db: LedgerSqliteDb, id: string) {
  const [row] = await db
    .select()
    .from(schema.transactions)
    .where(eq(schema.transactions.id, id));
  return row ?? null;
}

export async function getAccount(db: LedgerSqliteDb, id: string) {
  const [row] = await db
    .select()
    .from(schema.accounts)
    .where(eq(schema.accounts.id, id));
  return row ?? null;
}

export async function listAccounts(db: LedgerSqliteDb) {
  return db.select().from(schema.accounts).orderBy(desc(schema.accounts.createdAt));
}

export async function listCategories(db: LedgerSqliteDb, kind?: "income" | "expense") {
  if (kind) {
    return db
      .select()
      .from(schema.categories)
      .where(eq(schema.categories.kind, kind))
      .orderBy(schema.categories.name);
  }
  return db.select().from(schema.categories).orderBy(schema.categories.name);
}
