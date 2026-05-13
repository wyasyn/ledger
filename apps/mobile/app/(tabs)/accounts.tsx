import { useCallback, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Link, useFocusEffect } from "expo-router";
import { formatMinor, minorAmount, type MinorAmount } from "@ledger/domain";
import { listAccounts } from "@ledger/db/queries";
import { useDb } from "../../src/lib/db-provider";
import { balanceForAccount } from "../../src/lib/balances";

export default function AccountsScreen() {
  const db = useDb();
  const [accounts, setAccounts] = useState<
    Awaited<ReturnType<typeof listAccounts>>
  >([]);
  const [balances, setBalances] = useState<Record<string, MinorAmount>>({});

  const reload = useCallback(async () => {
    const acc = await listAccounts(db);
    setAccounts(acc);
    const b: Record<string, MinorAmount> = {};
    for (const a of acc) {
      b[a.id] = await balanceForAccount(db, a.id);
    }
    setBalances(b);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return (
    <View style={styles.wrap}>
      <View style={styles.actions}>
        <Link href="/account/new" asChild>
          <Pressable style={styles.btn}>
            <Text style={styles.btnText}>+ Account</Text>
          </Pressable>
        </Link>
        <Link href="/transfer" asChild>
          <Pressable style={[styles.btn, styles.btnSecondary]}>
            <Text style={styles.btnSecondaryText}>Transfer</Text>
          </Pressable>
        </Link>
      </View>
      <FlatList
        data={accounts}
        keyExtractor={(a) => a.id}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No accounts yet. Create Cash, Mobile Money, or Bank accounts.
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.emoji}>{item.emoji ?? "💳"}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.type}>{item.type.replace("_", " ")}</Text>
              </View>
            </View>
            <Text style={styles.bal}>
              {formatMinor(balances[item.id] ?? minorAmount(0), item.currency)}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#020617", padding: 12 },
  actions: { flexDirection: "row", gap: 10, marginBottom: 8 },
  btn: {
    flex: 1,
    backgroundColor: "#0ea5e9",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  btnText: { color: "#0f172a", fontWeight: "800" },
  btnSecondary: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#334155",
  },
  btnSecondaryText: { color: "#e2e8f0", fontWeight: "700" },
  card: {
    backgroundColor: "#0f172a",
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#1e293b",
  },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  emoji: { fontSize: 28 },
  name: { color: "#f8fafc", fontSize: 17, fontWeight: "700" },
  type: { color: "#94a3b8", textTransform: "capitalize", marginTop: 2 },
  bal: {
    marginTop: 10,
    color: "#38bdf8",
    fontSize: 20,
    fontWeight: "800",
  },
  empty: { color: "#94a3b8", textAlign: "center", marginTop: 32 },
});
