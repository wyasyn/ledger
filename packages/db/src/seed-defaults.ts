import * as schema from "./schema-sqlite.js";
import type { LedgerSqliteDb } from "./sqlite-db.js";

function isoNow(): string {
  return new Date().toISOString();
}

/** Idempotent seed: safe to call on every app launch (offline-first). */
export async function seedDefaultCategories(db: LedgerSqliteDb): Promise<void> {
  const t = isoNow();
  const rows: (typeof schema.categories.$inferInsert)[] = [
    {
      id: "cat-salary",
      name: "Salary",
      kind: "income",
      emoji: "💼",
      color: "#22c55e",
      budgetMinor: null,
      createdAt: t,
      updatedAt: t,
    },
    {
      id: "cat-business",
      name: "Business",
      kind: "income",
      emoji: "📈",
      color: "#4ade80",
      budgetMinor: null,
      createdAt: t,
      updatedAt: t,
    },
    {
      id: "cat-food",
      name: "Food",
      kind: "expense",
      emoji: "🍽️",
      color: "#f97316",
      budgetMinor: null,
      createdAt: t,
      updatedAt: t,
    },
    {
      id: "cat-transport",
      name: "Transport",
      kind: "expense",
      emoji: "🚌",
      color: "#38bdf8",
      budgetMinor: null,
      createdAt: t,
      updatedAt: t,
    },
    {
      id: "cat-utilities",
      name: "Utilities",
      kind: "expense",
      emoji: "💡",
      color: "#a78bfa",
      budgetMinor: null,
      createdAt: t,
      updatedAt: t,
    },
    {
      id: "cat-other-exp",
      name: "Other",
      kind: "expense",
      emoji: "📦",
      color: "#94a3b8",
      budgetMinor: null,
      createdAt: t,
      updatedAt: t,
    },
  ];

  for (const row of rows) {
    await db.insert(schema.categories).values(row).onConflictDoNothing();
  }
}
