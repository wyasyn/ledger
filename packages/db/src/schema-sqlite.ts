import { relations } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

export const accounts = sqliteTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    type: text("type", { enum: ["cash", "mobile_money", "bank"] }).notNull(),
    currency: text("currency").notNull().default("KES"),
    emoji: text("emoji"),
    color: text("color"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [index("accounts_updated_idx").on(t.updatedAt)],
);

export const categories = sqliteTable(
  "categories",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    kind: text("kind", { enum: ["income", "expense"] }).notNull(),
    emoji: text("emoji"),
    color: text("color"),
    budgetMinor: integer("budget_minor"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [index("categories_kind_idx").on(t.kind)],
);

export const transactions = sqliteTable(
  "transactions",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    categoryId: text("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    type: text("type", { enum: ["income", "expense"] }).notNull(),
    amountMinor: integer("amount_minor").notNull(),
    occurredOn: text("occurred_on").notNull(),
    note: text("note"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [
    index("tx_account_date_idx").on(t.accountId, t.occurredOn),
    index("tx_date_idx").on(t.occurredOn),
  ],
);

export const transfers = sqliteTable(
  "transfers",
  {
    id: text("id").primaryKey(),
    fromAccountId: text("from_account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    toAccountId: text("to_account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    amountMinor: integer("amount_minor").notNull(),
    occurredOn: text("occurred_on").notNull(),
    note: text("note"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [
    index("tr_from_idx").on(t.fromAccountId, t.occurredOn),
    index("tr_to_idx").on(t.toAccountId, t.occurredOn),
  ],
);

export const accountsRelations = relations(accounts, ({ many }) => ({
  transactions: many(transactions),
  transfersFrom: many(transfers, { relationName: "from" }),
  transfersTo: many(transfers, { relationName: "to" }),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  transactions: many(transactions),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  account: one(accounts, {
    fields: [transactions.accountId],
    references: [accounts.id],
  }),
  category: one(categories, {
    fields: [transactions.categoryId],
    references: [categories.id],
  }),
}));

export const transfersRelations = relations(transfers, ({ one }) => ({
  from: one(accounts, {
    fields: [transfers.fromAccountId],
    references: [accounts.id],
    relationName: "from",
  }),
  to: one(accounts, {
    fields: [transfers.toAccountId],
    references: [accounts.id],
    relationName: "to",
  }),
}));

export type AccountRow = typeof accounts.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;
export type TransactionRow = typeof transactions.$inferSelect;
export type TransferRow = typeof transfers.$inferSelect;
