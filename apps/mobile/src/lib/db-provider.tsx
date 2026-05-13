import { createContext, useContext, useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { openDatabaseSync } from "expo-sqlite";
import { SQLITE_BOOTSTRAP_DDL } from "@ledger/db/bootstrap-sqlite";
import { createExpoDrizzle, type LedgerSqliteDb } from "@ledger/db/expo";
import { seedDefaultCategories } from "@ledger/db/seed-defaults";

const DbContext = createContext<LedgerSqliteDb | null>(null);

export function DbProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<LedgerSqliteDb | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const sqlite = openDatabaseSync("ledger.db");
        await sqlite.execAsync(SQLITE_BOOTSTRAP_DDL);
        const drizzle = createExpoDrizzle(sqlite);
        await seedDefaultCategories(drizzle);
        if (active) setDb(drizzle);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Database error</Text>
        <Text style={styles.errorBody}>{error}</Text>
      </View>
    );
  }

  if (!db) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#38bdf8" />
        <Text style={styles.hint}>Loading local ledger…</Text>
      </View>
    );
  }

  return <DbContext.Provider value={db}>{children}</DbContext.Provider>;
}

export function useDb(): LedgerSqliteDb {
  const ctx = useContext(DbContext);
  if (!ctx) {
    throw new Error("useDb must be used within DbProvider after DB is ready");
  }
  return ctx;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#020617",
    padding: 24,
  },
  hint: {
    marginTop: 12,
    color: "#94a3b8",
    fontSize: 14,
  },
  errorTitle: {
    color: "#fecaca",
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
  },
  errorBody: {
    color: "#cbd5e1",
    textAlign: "center",
  },
});
