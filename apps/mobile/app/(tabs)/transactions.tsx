import { useCallback, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Link, useFocusEffect } from "expo-router";
import { formatMinor } from "@ledger/domain";
import { listAllTransactions, listCategories } from "@ledger/db/queries";
import { useDb } from "../../src/lib/db-provider";

export default function TransactionsScreen() {
  const db = useDb();
  const [rows, setRows] = useState<
    Awaited<ReturnType<typeof listAllTransactions>>
  >([]);
  const [cats, setCats] = useState<
    Awaited<ReturnType<typeof listCategories>>
  >([]);

  const reload = useCallback(async () => {
    setRows(await listAllTransactions(db));
    setCats(await listCategories(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const catName = (id: string | null) =>
    id ? cats.find((c) => c.id === id)?.name ?? id : "—";

  return (
    <View style={styles.wrap}>
      <Link href="/transaction/new" asChild>
        <Pressable style={styles.fab}>
          <Text style={styles.fabText}>+ New entry</Text>
        </Pressable>
      </Link>
      <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 32 }}
        ListEmptyComponent={
          <Text style={styles.empty}>No transactions yet.</Text>
        }
        renderItem={({ item }) => (
          <Link href={`/transaction/${item.id}`} asChild>
            <Pressable style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>
                  {item.type === "income" ? "Income" : "Expense"} ·{" "}
                  {catName(item.categoryId)}
                </Text>
                <Text style={styles.sub}>{item.occurredOn}</Text>
                {item.note ? (
                  <Text style={styles.note} numberOfLines={1}>
                    {item.note}
                  </Text>
                ) : null}
              </View>
              <Text
                style={[
                  styles.amt,
                  { color: item.type === "income" ? "#4ade80" : "#fb7185" },
                ]}
              >
                {item.type === "income" ? "+" : "−"}
                {formatMinor(item.amountMinor, "KES")}
              </Text>
            </Pressable>
          </Link>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#020617", paddingHorizontal: 12 },
  fab: {
    marginVertical: 12,
    alignSelf: "flex-end",
    backgroundColor: "#0ea5e9",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  fabText: { color: "#0f172a", fontWeight: "800" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#1e293b",
    gap: 8,
  },
  title: { color: "#f8fafc", fontWeight: "600" },
  sub: { color: "#64748b", marginTop: 2, fontSize: 12 },
  note: { color: "#94a3b8", marginTop: 4, fontSize: 12 },
  amt: { fontWeight: "800", fontSize: 15 },
  empty: { color: "#94a3b8", textAlign: "center", marginTop: 40 },
});
