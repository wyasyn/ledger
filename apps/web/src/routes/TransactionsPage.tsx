import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatMinor } from "@ledger/domain";
import { listAllTransactions, listCategories } from "@ledger/db/queries";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useLedgerDb } from "@/lib/db-context";

export function TransactionsPage() {
  const { db, ready, error } = useLedgerDb();
  const [rows, setRows] = useState<
    Awaited<ReturnType<typeof listAllTransactions>>
  >([]);
  const [cats, setCats] = useState<
    Awaited<ReturnType<typeof listCategories>>
  >([]);

  const reload = useCallback(async () => {
    if (!db) return;
    setRows(await listAllTransactions(db));
    setCats(await listCategories(db));
  }, [db]);

  useEffect(() => {
    if (!ready || !db) return;
    void reload();
  }, [ready, db, reload]);

  const catName = (id: string | null) =>
    id ? cats.find((c) => c.id === id)?.name ?? id : "—";

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6 text-destructive">{error}</CardContent>
      </Card>
    );
  }

  if (!ready) {
    return <Skeleton className="h-96" />;
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div className="flex justify-end">
        <Button asChild>
          <Link to="/transactions/new">+ New entry</Link>
        </Button>
      </div>
      <Card>
        <CardContent className="flex flex-col divide-y divide-border p-0">
          {rows.length === 0 ? (
            <p className="p-8 text-center text-muted-foreground">
              No transactions yet.
            </p>
          ) : (
            rows.map((item) => (
              <Link
                key={item.id}
                to={`/transactions/${item.id}`}
                className="flex flex-row items-start gap-4 px-4 py-4 hover:bg-muted/40"
              >
                <div className="flex-1">
                  <p className="font-medium">
                    {item.type === "income" ? "Income" : "Expense"} ·{" "}
                    {catName(item.categoryId)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.occurredOn}
                  </p>
                  {item.note ? (
                    <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">
                      {item.note}
                    </p>
                  ) : null}
                </div>
                <span
                  className={
                    item.type === "income"
                      ? "font-semibold text-emerald-400"
                      : "font-semibold text-rose-400"
                  }
                >
                  {item.type === "income" ? "+" : "−"}
                  {formatMinor(item.amountMinor, "KES")}
                </span>
              </Link>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
