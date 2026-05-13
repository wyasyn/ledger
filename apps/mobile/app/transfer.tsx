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
import { router, useFocusEffect } from "expo-router";
import * as schema from "@ledger/db/schema-sqlite";
import { listAccounts } from "@ledger/db/queries";
import { assertTransferValid, minorAmount } from "@ledger/domain";
import { useDb } from "../src/lib/db-provider";
import { newId, todayLocalISODate } from "../src/lib/ids";

export default function TransferScreen() {
  const db = useDb();
  const [accounts, setAccounts] = useState<
    Awaited<ReturnType<typeof listAccounts>>
  >([]);
  const [fromId, setFromId] = useState<string | null>(null);
  const [toId, setToId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [occurredOn, setOccurredOn] = useState(todayLocalISODate());

  const reload = useCallback(async () => {
    const acc = await listAccounts(db);
    setAccounts(acc);
    setFromId((prev) => prev ?? acc[0]?.id ?? null);
    setToId((prev) => {
      if (prev && acc.some((a) => a.id === prev)) return prev;
      return acc[1]?.id ?? acc[0]?.id ?? null;
    });
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const save = async () => {
    if (!fromId || !toId) {
      Alert.alert("Accounts", "Pick both accounts.");
      return;
    }
    const major = Number.parseFloat(amount.replace(",", "."));
    if (!Number.isFinite(major) || major <= 0) {
      Alert.alert("Amount", "Enter a positive amount.");
      return;
    }
    const minor = Math.round(major * 100);
    const tr = {
      id: newId(),
      fromAccountId: fromId,
      toAccountId: toId,
      amountMinor: minorAmount(minor),
      occurredOn,
      createdAt: new Date().toISOString(),
    };
    try {
      assertTransferValid(tr);
    } catch (e) {
      Alert.alert("Invalid transfer", e instanceof Error ? e.message : String(e));
      return;
    }
    const t = new Date().toISOString();
    try {
      await db.insert(schema.transfers).values({
        id: tr.id,
        fromAccountId: tr.fromAccountId,
        toAccountId: tr.toAccountId,
        amountMinor: minor,
        occurredOn: tr.occurredOn,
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
      <Text style={styles.label}>From</Text>
      <View style={styles.wrap}>
        {accounts.map((a) => (
          <Pressable
            key={a.id}
            onPress={() => setFromId(a.id)}
            style={[styles.chip, fromId === a.id && styles.chipOn]}
          >
            <Text style={[styles.chipText, fromId === a.id && styles.chipTextOn]}>
              {a.emoji ?? "💳"} {a.name}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>To</Text>
      <View style={styles.wrap}>
        {accounts.map((a) => (
          <Pressable
            key={a.id}
            onPress={() => setToId(a.id)}
            style={[styles.chip, toId === a.id && styles.chipOn]}
          >
            <Text style={[styles.chipText, toId === a.id && styles.chipTextOn]}>
              {a.emoji ?? "💳"} {a.name}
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

      <Text style={styles.label}>Note (optional)</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Reason"
        placeholderTextColor="#64748b"
        style={styles.input}
      />

      <Pressable style={styles.save} onPress={() => void save()}>
        <Text style={styles.saveText}>Save transfer</Text>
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
  chipText: { color: "#e2e8f0", fontWeight: "600" },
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
