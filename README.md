# Ledger (`finance_tracker`)

Cross-platform personal finance tracker monorepo: **Expo (Android-first) mobile**, **Vite + React web** (sql.js + Tailwind + shadcn-style UI), and a small **Hono API** for future sync. Offline-first data uses **SQLite** via `expo-sqlite` (mobile) or **sql.js** (web) with **Drizzle**.

## Requirements

- Node **22+** (LTS recommended)
- **pnpm** 9+
- For Android builds: Android SDK / Studio (or use [EAS Build](https://docs.expo.dev/build/introduction/))
- For API Postgres checks: **PostgreSQL** and `DATABASE_URL` (optional for mobile-only work)

## Repo layout

| Path | Description |
|------|-------------|
| [`apps/mobile`](apps/mobile) | Expo Router app (dashboard, transactions, accounts, transfers, settings) |
| [`apps/web`](apps/web) | Vite + React offline client: **sql.js** + Drizzle, **Tailwind** + **shadcn-style** UI, **Recharts**, same `@ledger/db` queries as mobile |
| [`apps/api`](apps/api) | Hono service + Drizzle Postgres schema mirror (`/health`) |
| [`packages/domain`](packages/domain) | Pure TypeScript money + ledger + aggregates (+ Vitest) |
| [`packages/db`](packages/db) | Drizzle schemas (SQLite + Postgres), Expo + **sql.js** clients, shared `LedgerSqliteDb` type, queries, mutations, bootstrap DDL |

## Commands

```bash
pnpm install
pnpm dev --filter mobile      # Expo dev server
pnpm dev --filter web         # Vite dev server (http://localhost:5173)
pnpm dev --filter api         # API (http://localhost:8787) — needs DATABASE_URL for DB=up
pnpm test                     # Runs workspace tests (currently @ledger/domain)
pnpm build                    # Turbo build (web + api; mobile uses `expo export` script)
```

## Mobile (offline-first)

1. `cd` to repo root, `pnpm install`.
2. `pnpm dev --filter mobile` then open in **Expo Go** or an emulator.
3. Create **accounts**, then **income/expense** entries and **transfers**. Everything persists in `ledger.db` on device; **no network is required** for CRUD or charts.

### EAS / APK

- Configure [Expo Application Services](https://expo.dev) and run from `apps/mobile`:

  ```bash
  cd apps/mobile
  npx eas whoami   # login if needed
  npx eas build -p android --profile preview
  ```

- Profiles are defined in [`apps/mobile/eas.json`](apps/mobile/eas.json) (`preview` / `production` build **APK**).

### Offline testing checklist

1. Airplane mode **on** → create/edit/delete transactions and transfers → force-close app → reopen → data still there.
2. Repeat with transfers (two rows in the ledger model) and confirm balances on **Accounts** tab match expectations.

## API

- Copy [`.env.example`](.env.example) to `apps/api/.env` (or export env vars).
- `pnpm dev --filter api` — `GET /health` returns `{ ok: true, database: "up" }` when `DATABASE_URL` is valid.
- Push Postgres schema (dev): `pnpm --filter api db:push` (uses Drizzle Kit against [`packages/db/src/schema-pg.ts`](packages/db/src/schema-pg.ts)).

## Web (offline-first in the browser)

1. `pnpm install` from the repo root.
2. `pnpm dev --filter web` → open **http://localhost:5173**.
3. The app loads **sql.js** (SQLite WASM bundled by Vite), runs the same bootstrap DDL as mobile, and seeds default categories. **All CRUD and charts work with no network.**
4. The database file is **exported to IndexedDB** on a short debounce after writes and when the tab goes to the background (`visibilitychange`), so a normal reload keeps your data.

**Features (parity with mobile MVP):** dashboard (month picker, income/expense/net, category donut, net trend line, recent list), full transaction list + create/edit/delete, accounts with running balances + new account, transfers, settings blurb about future API sync.

**Stack:** Tailwind CSS, Radix-based UI primitives (shadcn-style), `react-router-dom`, `recharts`, `@ledger/domain` + `@ledger/db` (shared queries/mutations).

**Optional:** split `sql.js` into a dynamic `import()` later to shrink the first-load JS bundle (see Vite build chunk-size hint).

## Tech notes

- **Balances** and monthly aggregates are computed with `@ledger/domain` (`toLedgerRows`, `runningBalanceForAccount`, `monthlyOverview`, …) so mobile/web stay aligned as the web client grows.
- SQLite bootstrap DDL lives in [`packages/db/src/bootstrap-sqlite.ts`](packages/db/src/bootstrap-sqlite.ts) and is executed on startup before ORM queries.
- Default categories are inserted idempotently via [`packages/db/src/seed-defaults.ts`](packages/db/src/seed-defaults.ts) (`onConflictDoNothing`).

## License

Private / unlicensed unless you add a `LICENSE` file.
