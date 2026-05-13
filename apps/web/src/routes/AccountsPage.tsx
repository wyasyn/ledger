import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatMinor, minorAmount, type MinorAmount } from "@ledger/domain";
import { listAccounts } from "@ledger/db/queries";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { balanceForAccount } from "@/lib/balances";
import { useLedgerDb } from "@/lib/db-context";

export function AccountsPage() {
  const { db, ready, error } = useLedgerDb();
  const [accounts, setAccounts] = useState<
    Awaited<ReturnType<typeof listAccounts>>
  >([]);
  const [balances, setBalances] = useState<Record<string, MinorAmount>>({});

  const reload = useCallback(async () => {
    if (!db) return;
    const acc = await listAccounts(db);
    setAccounts(acc);
    const b: Record<string, MinorAmount> = {};
    for (const a of acc) {
      b[a.id] = await balanceForAccount(db, a.id);
    }
    setBalances(b);
  }, [db]);

  useEffect(() => {
    if (!ready || !db) return;
    void reload();
  }, [ready, db, reload]);

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6 text-destructive">{error}</CardContent>
      </Card>
    );
  }

  if (!ready) {
    return <Skeleton className="h-64" />;
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Button asChild className="flex-1">
          <Link to="/accounts/new">+ Account</Link>
        </Button>
        <Button asChild variant="outline" className="flex-1">
          <Link to="/transfer">Transfer</Link>
        </Button>
      </div>
      {accounts.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No accounts yet. Create Cash, Mobile Money, or Bank accounts.
          </CardContent>
        </Card>
      ) : (
        accounts.map((item) => (
          <Card key={item.id}>
            <CardHeader className="flex flex-row items-start gap-3">
              <span className="text-3xl">{item.emoji ?? "💳"}</span>
              <div className="flex-1">
                <CardTitle>{item.name}</CardTitle>
                <CardDescription className="capitalize">
                  {item.type.replace("_", " ")}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-primary">
                {formatMinor(balances[item.id] ?? minorAmount(0), item.currency)}
              </p>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
