import "dotenv/config";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { sql } from "drizzle-orm";
import * as schema from "@ledger/db/schema-pg";

const databaseUrl = process.env.DATABASE_URL;
const pool = databaseUrl
  ? new pg.Pool({ connectionString: databaseUrl })
  : null;

const db = pool ? drizzle(pool, { schema }) : null;

const app = new Hono();

app.get("/health", async (c) => {
  if (!db || !pool) {
    return c.json(
      {
        ok: false,
        service: "ledger-api",
        database: "not_configured",
        hint: "Set DATABASE_URL to enable Postgres checks.",
      },
      503,
    );
  }
  try {
    await db.execute(sql`select 1`);
    return c.json({ ok: true, service: "ledger-api", database: "up" });
  } catch (e) {
    return c.json(
      {
        ok: false,
        service: "ledger-api",
        database: "error",
        message: e instanceof Error ? e.message : String(e),
      },
      503,
    );
  }
});

app.get("/", (c) => c.json({ service: "ledger-api", docs: "/health" }));

const port = Number.parseInt(process.env.PORT ?? "8787", 10);

serve({ fetch: app.fetch, port });
console.log(`ledger-api listening on http://localhost:${port}`);
