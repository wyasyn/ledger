import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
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
import {
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useLedgerDb } from "@/lib/db-context";
import { currentMonthPrefix } from "@/lib/ids";

function shiftMonth(ym: MonthKey, delta: number): MonthKey {
  const [ys, ms] = ym.split("-").map(Number);
  const d = new Date(ys!, (ms ?? 1) - 1 + delta, 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}` as MonthKey;
}

export function DashboardPage() {
  const { db, ready, error } = useLedgerDb();
  const [month, setMonth] = useState<MonthKey>(currentMonthPrefix());
  const [monthTx, setMonthTx] = useState<
    Awaited<ReturnType<typeof listTransactionsForMonth>>
  >([]);
  const [allTx, setAllTx] = useState<
    Awaited<ReturnType<typeof listAllTransactions>>
  >([]);
  const [categories, setCategories] = useState<
    Awaited<ReturnType<typeof listCategories>>
  >([]);

  const reload = useCallback(async () => {
    if (!db) return;
    setMonthTx(await listTransactionsForMonth(db, month));
    setAllTx(await listAllTransactions(db));
    setCategories(await listCategories(db));
  }, [db, month]);

  useEffect(() => {
    if (!ready || !db) return;
    void reload();
  }, [ready, db, reload]);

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
        name: label,
        value: Math.max(major, 0.01),
        color,
      };
    });
  }, [spendByCat, catMeta]);

  const trend = useMemo(() => monthOverMonthNet(allTx), [allTx]);
  const lineData = useMemo(
    () =>
      trend.map((p) => ({
        month: p.month.slice(5),
        net: p.netMinor / 100,
      })),
    [trend],
  );

  const recent = monthTx.slice(0, 8);

  if (error) {
    return (
      <Card className="border-destructive">
        <CardHeader>
          <CardTitle>Database error</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!ready || !db) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setMonth((m) => shiftMonth(m, -1))}
        >
          ‹
        </Button>
        <h1 className="text-xl font-bold tabular-nums">{month}</h1>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setMonth((m) => shiftMonth(m, 1))}
        >
          ›
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-emerald-900/50 bg-emerald-950/30">
          <CardHeader className="pb-2">
            <CardDescription>Income</CardDescription>
            <CardTitle className="text-2xl text-emerald-400">
              {formatMinor(overview.totalIncomeMinor, "KES")}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-red-900/50 bg-red-950/30">
          <CardHeader className="pb-2">
            <CardDescription>Expenses</CardDescription>
            <CardTitle className="text-2xl text-rose-400">
              {formatMinor(overview.totalExpenseMinor, "KES")}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardDescription>Net this month</CardDescription>
          <CardTitle
            className={
              overview.netMinor >= 0 ? "text-emerald-400" : "text-rose-400"
            }
          >
            {formatMinor(overview.netMinor, "KES")}
          </CardTitle>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Spending by category</CardTitle>
          <CardDescription>Expenses in {month}</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {pieData.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No expenses this month yet.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={2}
                >
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) =>
                    typeof value === "number"
                      ? [`KES ${value.toFixed(2)}`, "Amount"]
                      : [String(value ?? ""), "Amount"]
                  }
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Month-to-month net</CardTitle>
          <CardDescription>Net balance by month (KES)</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          {lineData.length < 2 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Add entries across months to see the trend.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData} margin={{ left: 8, right: 8 }}>
                <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" />
                <YAxis stroke="hsl(var(--muted-foreground))" width={48} />
                <Tooltip
                  formatter={(value) =>
                    typeof value === "number"
                      ? [`KES ${value.toFixed(2)}`, "Net"]
                      : [String(value ?? ""), "Net"]
                  }
                />
                <Line
                  type="monotone"
                  dataKey="net"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={{ fill: "hsl(var(--primary))" }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent this month</CardTitle>
            <CardDescription>Latest entries</CardDescription>
          </div>
          <Button asChild>
            <Link to="/transactions/new">+ Add</Link>
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-0 divide-y divide-border p-0">
          {recent.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No transactions yet.
            </p>
          ) : (
            recent.map((t) => {
              const cat = t.categoryId ? catMeta.get(t.categoryId) : undefined;
              return (
                <Link
                  key={t.id}
                  to={`/transactions/${t.id}`}
                  className="flex flex-row items-center gap-3 px-6 py-3 transition-colors hover:bg-muted/50"
                >
                  <span className="text-xl">
                    {cat?.name?.slice(0, 1) ?? "•"}
                  </span>
                  <div className="flex-1">
                    <p className="font-medium text-foreground">
                      {t.type === "income" ? "Income" : "Expense"}
                      {cat ? ` · ${cat.name}` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">{t.occurredOn}</p>
                  </div>
                  <span
                    className={
                      t.type === "income"
                        ? "font-semibold text-emerald-400"
                        : "font-semibold text-rose-400"
                    }
                  >
                    {t.type === "income" ? "+" : "−"}
                    {formatMinor(t.amountMinor, "KES")}
                  </span>
                </Link>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
