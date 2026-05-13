import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import * as schema from "@ledger/db/schema-sqlite";
import { listAccounts, listCategories } from "@ledger/db/queries";
import { assertTransactionAmount, minorAmount } from "@ledger/domain";
import { useDb } from "../../src/lib/db-provider";
import { newId, todayLocalISODate } from "../../src/lib/ids";

export default function NewTransactionScreen() {
  const db = useDb();
  const [accounts, setAccounts] = useState<
    Awaited<ReturnType<typeof listAccounts>>
  >([]);
  const [categories, setCategories] = useState<
    Awaited<ReturnType<typeof listCategories>>
  >([]);
  const [type, setType] = useState<"income" | "expense">("expense");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [occurredOn, setOccurredOn] = useState(todayLocalISODate());
  const [accountId, setAccountId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const reloadAccounts = useCallback(async () => {
    const acc = await listAccounts(db);
    setAccounts(acc);
    setAccountId((prev) => prev ?? acc[0]?.id ?? null);
  }, [db]);

  const reloadCategories = useCallback(async () => {
    const cat = await listCategories(db, type);
    setCategories(cat);
    setCategoryId((prev) => {
      if (prev && cat.some((c) => c.id === prev)) return prev;
      return cat[0]?.id ?? null;
    });
  }, [db, type]);

  useFocusEffect(
    useCallback(() => {
      void reloadAccounts();
      void reloadCategories();
    }, [reloadAccounts, reloadCategories]),
  );

  useEffect(() => {
    void reloadCategories();
  }, [reloadCategories]);

  const save = async () => {
    if (!accountId) {
      Alert.alert("Account required", "Create an account first.");
      return;
    }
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
    const id = newId();
    const t = new Date().toISOString();
    try {
      await db.insert(schema.transactions).values({
        id,
        accountId,
        categoryId: categoryId ?? null,
        type,
        amountMinor: minor,
        occurredOn,
        note: note.trim() || null,
        createdAt: t,
        updatedAt: t,
      });
      router.back();
    } catch (e) {
      Alert.alert("Save failed", e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Type</Text>
      <View style={styles.row}>
        {(["expense", "income"] as const).map((k) => (
          <Pressable
            key={k}
            onPress={() => {
              setType(k);
              setCategoryId(null);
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
        placeholder="e.g. Lunch with client"
        placeholderTextColor="#64748b"
        style={styles.input}
      />

      <Pressable style={styles.save} onPress={() => void save()}>
        <Text style={styles.saveText}>Save entry</Text>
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
});
