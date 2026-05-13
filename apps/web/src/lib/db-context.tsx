import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { LedgerSqliteDb } from "@ledger/db/sqlite-db";
import type { Database } from "sql.js";
import { saveSqliteSnapshot } from "./idb-ledger.js";
import { openLedgerSqlJs } from "./open-ledger-sqljs.js";

type Ctx = {
  db: LedgerSqliteDb | null;
  error: string | null;
  ready: boolean;
  schedulePersist: () => void;
};

const DbCtx = createContext<Ctx | null>(null);

const PERSIST_DEBOUNCE_MS = 450;

export function DbProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<LedgerSqliteDb | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sqlJsRef = useRef<Database | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persistNow = useCallback(() => {
    const raw = sqlJsRef.current;
    if (!raw) return;
    const data = raw.export();
    void saveSqliteSnapshot(data);
  }, []);

  const schedulePersist = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      persistNow();
    }, PERSIST_DEBOUNCE_MS);
  }, [persistNow]);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const { drizzleDb, sqlJsDb } = await openLedgerSqlJs();
        if (!alive) return;
        sqlJsRef.current = sqlJsDb;
        setDb(drizzleDb);
      } catch (e) {
        if (!alive) return;
        setError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => {
      alive = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden") persistNow();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [persistNow]);

  const value = useMemo<Ctx>(
    () => ({
      db,
      error,
      ready: db != null && error == null,
      schedulePersist,
    }),
    [db, error, schedulePersist],
  );

  return <DbCtx.Provider value={value}>{children}</DbCtx.Provider>;
}

export function useLedgerDb(): Ctx {
  const v = useContext(DbCtx);
  if (!v) throw new Error("useLedgerDb must be used within DbProvider");
  return v;
}
