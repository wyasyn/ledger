import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as schema from "@ledger/db/schema-sqlite";
import { listAccounts, listCategories } from "@ledger/db/queries";
import { assertTransactionAmount, minorAmount } from "@ledger/domain";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLedgerDb } from "@/lib/db-context";
import { newId, todayLocalISODate } from "@/lib/ids";
import { cn } from "@/lib/utils";

export function TransactionNewPage() {
  const navigate = useNavigate();
  const { db, ready, schedulePersist } = useLedgerDb();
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
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const reloadAccounts = useCallback(async () => {
    if (!db) return;
    const acc = await listAccounts(db);
    setAccounts(acc);
    setAccountId((prev) => prev ?? acc[0]?.id ?? null);
  }, [db]);

  const reloadCategories = useCallback(async () => {
    if (!db) return;
    const cat = await listCategories(db, type);
    setCategories(cat);
    setCategoryId((prev) => {
      if (prev && cat.some((c) => c.id === prev)) return prev;
      return cat[0]?.id ?? null;
    });
  }, [db, type]);

  useEffect(() => {
    if (!ready || !db) return;
    void reloadAccounts();
  }, [ready, db, reloadAccounts]);

  useEffect(() => {
    if (!ready || !db) return;
    void reloadCategories();
  }, [ready, db, reloadCategories, type]);

  const save = async () => {
    if (!db) return;
    if (!accountId) {
      setErr("Create an account first.");
      return;
    }
    const major = Number.parseFloat(amount.replace(",", "."));
    if (!Number.isFinite(major) || major <= 0) {
      setErr("Enter a positive amount.");
      return;
    }
    const minor = Math.round(major * 100);
    try {
      assertTransactionAmount(type, minorAmount(minor));
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      return;
    }
    setSaving(true);
    setErr(null);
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
      schedulePersist();
      navigate("/transactions");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  if (!ready || !db) {
    return null;
  }

  return (
    <div className="mx-auto max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle>New entry</CardTitle>
          <CardDescription>Income or expense</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>Type</Label>
            <div className="flex flex-wrap gap-2">
              {(["expense", "income"] as const).map((k) => (
                <Button
                  key={k}
                  type="button"
                  size="sm"
                  variant={type === k ? "default" : "outline"}
                  onClick={() => {
                    setType(k);
                    setCategoryId(null);
                  }}
                >
                  {k}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="amt">Amount (KES)</Label>
            <Input
              id="amt"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="dt">Date</Label>
            <Input
              id="dt"
              value={occurredOn}
              onChange={(e) => setOccurredOn(e.target.value)}
              placeholder="YYYY-MM-DD"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Account</Label>
            <div className="flex flex-wrap gap-2">
              {accounts.map((a) => (
                <Button
                  key={a.id}
                  type="button"
                  size="sm"
                  variant={accountId === a.id ? "default" : "outline"}
                  onClick={() => setAccountId(a.id)}
                >
                  {a.emoji ?? "💳"} {a.name}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Category</Label>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <Button
                  key={c.id}
                  type="button"
                  size="sm"
                  variant={categoryId === c.id ? "default" : "outline"}
                  onClick={() => setCategoryId(c.id)}
                >
                  {c.emoji ?? "🏷️"} {c.name}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="note">Note (optional)</Label>
            <Input
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Lunch with client"
            />
          </div>

          {err ? (
            <p className={cn("text-sm text-destructive")} role="alert">
              {err}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void save()} disabled={saving}>
              Save entry
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
            >
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
