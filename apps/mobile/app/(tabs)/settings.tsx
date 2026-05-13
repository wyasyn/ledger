import { ScrollView, StyleSheet, Text, View } from "react-native";

export default function SettingsScreen() {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.h1}>Ledger</Text>
      <Text style={styles.p}>
        This build is offline-first. All finance data stays on this device in a
        local SQLite database. No network calls are required for day-to-day use.
      </Text>
      <View style={styles.card}>
        <Text style={styles.h2}>Cloud sync</Text>
        <Text style={styles.p}>
          Optional sync with the Ledger API will land here once the backend sync
          contract is wired. Your local ledger remains the source of truth.
        </Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.h2}>Testing offline</Text>
        <Text style={styles.p}>
          Enable airplane mode, then create accounts, transactions, and transfers.
          Force-close the app and reopen — data should still be present.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
    backgroundColor: "#020617",
  },
  h1: {
    color: "#f8fafc",
    fontSize: 24,
    fontWeight: "800",
    marginBottom: 12,
  },
  h2: { color: "#e2e8f0", fontSize: 16, fontWeight: "700", marginBottom: 8 },
  p: { color: "#94a3b8", lineHeight: 22, marginBottom: 12 },
  card: {
    backgroundColor: "#0f172a",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#1e293b",
    marginBottom: 12,
  },
});
