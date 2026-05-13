import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import * as schema from "@ledger/db/schema-sqlite";
import { useDb } from "../../src/lib/db-provider";
import { newId } from "../../src/lib/ids";

const types = ["cash", "mobile_money", "bank"] as const;

export default function NewAccountScreen() {
  const db = useDb();
  const [name, setName] = useState("");
  const [type, setType] = useState<(typeof types)[number]>("cash");
  const [emoji, setEmoji] = useState("💵");
  const [color, setColor] = useState("#38bdf8");

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert("Name required", "Give this account a short name.");
      return;
    }
    const id = newId();
    const t = new Date().toISOString();
    try {
      await db.insert(schema.accounts).values({
        id,
        name: trimmed,
        type,
        currency: "KES",
        emoji: emoji.trim() || null,
        color: color.trim() || null,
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
      <Text style={styles.label}>Name</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="e.g. M-Pesa Personal"
        placeholderTextColor="#64748b"
        style={styles.input}
      />

      <Text style={styles.label}>Kind</Text>
      <View style={styles.wrap}>
        {types.map((k) => (
          <Pressable
            key={k}
            onPress={() => setType(k)}
            style={[styles.chip, type === k && styles.chipOn]}
          >
            <Text style={[styles.chipText, type === k && styles.chipTextOn]}>
              {k.replace("_", " ")}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Emoji tag</Text>
      <TextInput
        value={emoji}
        onChangeText={setEmoji}
        placeholder="💵"
        placeholderTextColor="#64748b"
        style={styles.input}
      />

      <Text style={styles.label}>Colour (hex)</Text>
      <TextInput
        value={color}
        onChangeText={setColor}
        placeholder="#38bdf8"
        placeholderTextColor="#64748b"
        autoCapitalize="none"
        style={styles.input}
      />

      <Pressable style={styles.save} onPress={() => void save()}>
        <Text style={styles.saveText}>Create account</Text>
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
