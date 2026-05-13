/**
 * Initial DDL for Expo SQLite. Keep in sync with {@link ./schema-sqlite.ts}.
 * Applied once on app startup before Drizzle queries.
 */
export const SQLITE_BOOTSTRAP_DDL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS "accounts" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "type" text NOT NULL,
  "currency" text DEFAULT 'KES' NOT NULL,
  "emoji" text,
  "color" text,
  "created_at" text NOT NULL,
  "updated_at" text NOT NULL
);
CREATE INDEX IF NOT EXISTS "accounts_updated_idx" ON "accounts" ("updated_at");

CREATE TABLE IF NOT EXISTS "categories" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "kind" text NOT NULL,
  "emoji" text,
  "color" text,
  "budget_minor" integer,
  "created_at" text NOT NULL,
  "updated_at" text NOT NULL
);
CREATE INDEX IF NOT EXISTS "categories_kind_idx" ON "categories" ("kind");

CREATE TABLE IF NOT EXISTS "transactions" (
  "id" text PRIMARY KEY NOT NULL,
  "account_id" text NOT NULL,
  "category_id" text,
  "type" text NOT NULL,
  "amount_minor" integer NOT NULL,
  "occurred_on" text NOT NULL,
  "note" text,
  "created_at" text NOT NULL,
  "updated_at" text NOT NULL,
  FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON UPDATE no action ON DELETE set null
);
CREATE INDEX IF NOT EXISTS "tx_account_date_idx" ON "transactions" ("account_id","occurred_on");
CREATE INDEX IF NOT EXISTS "tx_date_idx" ON "transactions" ("occurred_on");

CREATE TABLE IF NOT EXISTS "transfers" (
  "id" text PRIMARY KEY NOT NULL,
  "from_account_id" text NOT NULL,
  "to_account_id" text NOT NULL,
  "amount_minor" integer NOT NULL,
  "occurred_on" text NOT NULL,
  "note" text,
  "created_at" text NOT NULL,
  "updated_at" text NOT NULL,
  FOREIGN KEY ("from_account_id") REFERENCES "accounts"("id") ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY ("to_account_id") REFERENCES "accounts"("id") ON UPDATE no action ON DELETE cascade
);
CREATE INDEX IF NOT EXISTS "tr_from_idx" ON "transfers" ("from_account_id","occurred_on");
CREATE INDEX IF NOT EXISTS "tr_to_idx" ON "transfers" ("to_account_id","occurred_on");
`;
