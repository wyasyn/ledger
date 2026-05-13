import { useCallback, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  getTransactionById,
  listAccounts,
  listCategories,
} from "@ledger/db/queries";
import {
  deleteTransactionById,
  updateTransactionById,
} from "@ledger/db/mutations-sqlite";
import { assertTransactionAmount, minorAmount } from "@ledger/domain";
import { useDb } from "../../src/lib/db-provider";

export default function EditTransactionScreen() {
  const db = useDb();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [accounts, setAccounts] = useState<
    Awaited<ReturnType<typeof listAccounts>>
  >([]);
  const [categories, setCategories] = useState<
    Awaited<ReturnType<typeof listCategories>>
  >([]);
  const [type, setType] = useState<"income" | "expense">("expense");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [occurredOn, setOccurredOn] = useState("");
  const [accountId, setAccountId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    const row = await getTransactionById(db, id);
    if (!row) {
      Alert.alert("Missing", "This entry no longer exists.");
      router.back();
      return;
    }
    const ty = row.type;
    setType(ty);
    setAmount(String(row.amountMinor / 100));
    setNote(row.note ?? "");
    setOccurredOn(row.occurredOn);
    setAccountId(row.accountId);
    setCategoryId(row.categoryId);

    const acc = await listAccounts(db);
    const cat = await listCategories(db, ty);
    setAccounts(acc);
    setCategories(cat);
    if (!acc.some((a) => a.id === row.accountId) && acc[0]) {
      setAccountId(acc[0].id);
    }
    if (!cat.some((c) => c.id === row.categoryId) && cat[0]) {
      setCategoryId(cat[0].id);
    }
  }, [db, id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const save = async () => {
    if (!id || !accountId) return;
    const major = Number.parseFloat(amount.replace(",", "."));
    if (!Number.isFinite(major) || major <= 0) {
      Alert.alert("Invalid amount", "Enter a positive amount.");
      return;
    }
    const minor = Math.round(major * 100);
    try {
      assertTransactionAmount(type, minorAmount(minor));
    } catch (e) {
      Alert.alert("Invalid", e instanceof Error ? e.message : String(e));
      return;
    }
    const t = new Date().toISOString();
    try {
      await updateTransactionById(db, id, {
        accountId,
        categoryId: categoryId ?? null,
        type,
        amountMinor: minor,
        occurredOn,
        note: note.trim() || null,
        updatedAt: t,
      });
      router.back();
    } catch (e) {
      Alert.alert("Save failed", e instanceof Error ? e.message : String(e));
    }
  };

  const remove = () => {
    if (!id) return;
    Alert.alert("Delete entry", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          void (async () => {
            try {
              await deleteTransactionById(db, id);
              router.back();
            } catch (e) {
              Alert.alert(
                "Delete failed",
                e instanceof Error ? e.message : String(e),
              );
            }
          })();
        },
      },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Type</Text>
      <View style={styles.row}>
        {(["expense", "income"] as const).map((k) => (
          <Pressable
            key={k}
            onPress={async () => {
              setType(k);
              setCategoryId(null);
              const cat = await listCategories(db, k);
              setCategories(cat);
              setCategoryId(cat[0]?.id ?? null);
            }}
            style={[styles.chip, type === k && styles.chipOn]}
          >
            <Text style={[styles.chipText, type === k && styles.chipTextOn]}>
              {k}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Amount (KES)</Text>
      <TextInput
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder="0.00"
        placeholderTextColor="#64748b"
        style={styles.input}
      />

      <Text style={styles.label}>Date</Text>
      <TextInput
        value={occurredOn}
        onChangeText={setOccurredOn}
        placeholder="YYYY-MM-DD"
        placeholderTextColor="#64748b"
        style={styles.input}
      />

      <Text style={styles.label}>Account</Text>
      <View style={styles.wrap}>
        {accounts.map((a) => (
          <Pressable
            key={a.id}
            onPress={() => setAccountId(a.id)}
            style={[styles.chip, accountId === a.id && styles.chipOn]}
          >
            <Text
              style={[styles.chipText, accountId === a.id && styles.chipTextOn]}
            >
              {a.emoji ?? "💳"} {a.name}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Category</Text>
      <View style={styles.wrap}>
        {categories.map((c) => (
          <Pressable
            key={c.id}
            onPress={() => setCategoryId(c.id)}
            style={[styles.chip, categoryId === c.id && styles.chipOn]}
          >
            <Text
              style={[styles.chipText, categoryId === c.id && styles.chipTextOn]}
            >
              {c.emoji ?? "🏷️"} {c.name}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Note (optional)</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Note"
        placeholderTextColor="#64748b"
        style={styles.input}
      />

      <Pressable style={styles.save} onPress={() => void save()}>
        <Text style={styles.saveText}>Save changes</Text>
      </Pressable>

      <Pressable style={styles.danger} onPress={remove}>
        <Text style={styles.dangerText}>Delete entry</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
    backgroundColor: "#020617",
  },
  label: {
    color: "#94a3b8",
    marginTop: 12,
    marginBottom: 6,
    fontWeight: "600",
  },
  input: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#f8fafc",
    fontSize: 16,
  },
  row: { flexDirection: "row", gap: 10 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
  },
  chipOn: { backgroundColor: "#0ea5e9", borderColor: "#38bdf8" },
  chipText: { color: "#e2e8f0", fontWeight: "600", textTransform: "capitalize" },
  chipTextOn: { color: "#0f172a" },
  save: {
    marginTop: 24,
    backgroundColor: "#22c55e",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  saveText: { color: "#052e16", fontWeight: "900", fontSize: 16 },
  danger: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#7f1d1d",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    backgroundColor: "#450a0a",
  },
  dangerText: { color: "#fecaca", fontWeight: "800" },
});
