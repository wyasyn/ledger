import { useCallback, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Dimensions,
} from "react-native";
import { Link, useFocusEffect } from "expo-router";
import { PieChart, LineChart } from "react-native-gifted-charts";
import {
  formatMinor,
  monthlyOverview,
  monthOverMonthNet,
  spendingByCategory,
  type MonthKey,
} from "@ledger/domain";
import {
  listAllTransactions,
  listCategories,
  listTransactionsForMonth,
} from "@ledger/db/queries";
import { useDb } from "../../src/lib/db-provider";
import { currentMonthPrefix } from "../../src/lib/ids";

function shiftMonth(ym: MonthKey, delta: number): MonthKey {
  const [ys, ms] = ym.split("-").map(Number);
  const d = new Date(ys, ms - 1 + delta, 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}` as MonthKey;
}

export default function DashboardScreen() {
  const db = useDb();
  const [month, setMonth] = useState<MonthKey>(currentMonthPrefix());
  const [monthTx, setMonthTx] = useState<Awaited<
    ReturnType<typeof listTransactionsForMonth>
  > >([]);
  const [allTx, setAllTx] = useState<Awaited<
    ReturnType<typeof listAllTransactions>
  > >([]);
  const [categories, setCategories] = useState<
    Awaited<ReturnType<typeof listCategories>>
  >([]);

  const reload = useCallback(async () => {
    setMonthTx(await listTransactionsForMonth(db, month));
    setAllTx(await listAllTransactions(db));
    setCategories(await listCategories(db));
  }, [db, month]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const overview = useMemo(
    () => monthlyOverview(month, monthTx),
    [month, monthTx],
  );

  const spendByCat = useMemo(
    () => spendingByCategory(month, monthTx),
    [month, monthTx],
  );

  const catMeta = useMemo(() => {
    const m = new Map<string, { name: string; color: string }>();
    for (const c of categories) {
      m.set(c.id, { name: c.name, color: c.color ?? "#64748b" });
    }
    return m;
  }, [categories]);

  const pieData = useMemo(() => {
    if (spendByCat.length === 0) return [];
    return spendByCat.map((s) => {
      const meta = catMeta.get(s.categoryId);
      const label = meta?.name ?? s.categoryId;
      const color = meta?.color ?? "#38bdf8";
      const major = s.totalExpenseMinor / 100;
      return {
        value: Math.max(major, 0.01),
        color,
        text: label,
      };
    });
  }, [spendByCat, catMeta]);

  const trend = useMemo(() => monthOverMonthNet(allTx), [allTx]);
  const lineData = useMemo(
    () =>
      trend.map((p) => ({
        value: p.netMinor / 100,
        label: p.month.slice(5),
      })),
    [trend],
  );

  const lineChartW = Dimensions.get("window").width - 48;
  const recent = monthTx.slice(0, 8);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.monthRow}>
        <Pressable
          onPress={() => setMonth((m) => shiftMonth(m, -1))}
          style={styles.monthBtn}
        >
          <Text style={styles.monthBtnText}>‹</Text>
        </Pressable>
        <Text style={styles.monthTitle}>{month}</Text>
        <Pressable
          onPress={() => setMonth((m) => shiftMonth(m, 1))}
          style={styles.monthBtn}
        >
          <Text style={styles.monthBtnText}>›</Text>
        </Pressable>
      </View>

      <View style={styles.cards}>
        <View style={[styles.card, styles.cardIncome]}>
          <Text style={styles.cardLabel}>Income</Text>
          <Text style={styles.cardValue}>
            {formatMinor(overview.totalIncomeMinor, "KES")}
          </Text>
        </View>
        <View style={[styles.card, styles.cardExpense]}>
          <Text style={styles.cardLabel}>Expenses</Text>
          <Text style={styles.cardValue}>
            {formatMinor(overview.totalExpenseMinor, "KES")}
          </Text>
        </View>
      </View>

      <View style={styles.netCard}>
        <Text style={styles.netLabel}>Net this month</Text>
        <Text
          style={[
            styles.netValue,
            { color: overview.netMinor >= 0 ? "#4ade80" : "#fb7185" },
          ]}
        >
          {formatMinor(overview.netMinor, "KES")}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Spending by category</Text>
      <View style={styles.chartBox}>
        {pieData.length === 0 ? (
          <Text style={styles.empty}>No expenses this month yet.</Text>
        ) : (
          <PieChart
            data={pieData}
            donut
            innerRadius={56}
            radius={90}
            innerCircleColor="#0f172a"
            showText
            textColor="#e2e8f0"
            textSize={11}
            showValuesAsLabels
            strokeWidth={0}
          />
        )}
      </View>

      <Text style={styles.sectionTitle}>Month-to-month net (KES)</Text>
      <View style={styles.chartBox}>
        {lineData.length < 2 ? (
          <Text style={styles.empty}>
            Add entries across months to see the trend.
          </Text>
        ) : (
          <LineChart
            data={lineData}
            width={lineChartW}
            height={200}
            spacing={48}
            thickness={2}
            color="#38bdf8"
            hideRules
            xAxisColor="#334155"
            yAxisColor="#334155"
            yAxisTextStyle={{ color: "#94a3b8", fontSize: 10 }}
            xAxisLabelTextStyle={{ color: "#94a3b8", fontSize: 10 }}
            curved
            areaChart
            startFillColor="rgba(56,189,248,0.35)"
            endFillColor="rgba(56,189,248,0.02)"
            backgroundColor="#0f172a"
          />
        )}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent this month</Text>
        <Link href="/transaction/new" asChild>
          <Pressable style={styles.addLink}>
            <Text style={styles.addLinkText}>+ Add</Text>
          </Pressable>
        </Link>
      </View>
      {recent.length === 0 ? (
        <Text style={styles.empty}>No transactions yet.</Text>
      ) : (
        recent.map((t) => {
          const cat = t.categoryId ? catMeta.get(t.categoryId) : undefined;
          return (
            <Link key={t.id} href={`/transaction/${t.id}`} asChild>
              <Pressable style={styles.row}>
                <Text style={styles.rowEmoji}>{cat?.name?.slice(0, 1) ?? "•"}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>
                    {t.type === "income" ? "Income" : "Expense"}
                    {cat ? ` · ${cat.name}` : ""}
                  </Text>
                  <Text style={styles.rowSub}>{t.occurredOn}</Text>
                </View>
                <Text
                  style={[
                    styles.rowAmt,
                    { color: t.type === "income" ? "#4ade80" : "#fb7185" },
                  ]}
                >
                  {t.type === "income" ? "+" : "−"}
                  {formatMinor(t.amountMinor, "KES")}
                </Text>
              </Pressable>
            </Link>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
    backgroundColor: "#020617",
  },
  monthRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    marginBottom: 16,
  },
  monthTitle: {
    color: "#f8fafc",
    fontSize: 20,
    fontWeight: "700",
  },
  monthBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#1e293b",
  },
  monthBtnText: {
    color: "#e2e8f0",
    fontSize: 22,
    fontWeight: "600",
  },
  cards: {
    flexDirection: "row",
    gap: 12,
  },
  card: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
  },
  cardIncome: { backgroundColor: "#052e16" },
  cardExpense: { backgroundColor: "#450a0a" },
  cardLabel: { color: "#cbd5e1", fontSize: 12, marginBottom: 6 },
  cardValue: { color: "#f8fafc", fontSize: 18, fontWeight: "700" },
  netCard: {
    marginTop: 12,
    borderRadius: 14,
    padding: 16,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1e293b",
  },
  netLabel: { color: "#94a3b8", fontSize: 13, marginBottom: 4 },
  netValue: { fontSize: 22, fontWeight: "800" },
  sectionTitle: {
    marginTop: 20,
    marginBottom: 8,
    color: "#e2e8f0",
    fontSize: 16,
    fontWeight: "700",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  chartBox: {
    backgroundColor: "#0f172a",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: "#1e293b",
    alignItems: "center",
  },
  empty: { color: "#94a3b8", padding: 16, textAlign: "center" },
  addLink: {
    backgroundColor: "#0ea5e9",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addLinkText: { color: "#0f172a", fontWeight: "700", fontSize: 13 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#1e293b",
    gap: 10,
  },
  rowEmoji: { fontSize: 20, width: 28, textAlign: "center" },
  rowTitle: { color: "#f1f5f9", fontWeight: "600" },
  rowSub: { color: "#64748b", fontSize: 12, marginTop: 2 },
  rowAmt: { fontWeight: "700", fontSize: 15 },
});
