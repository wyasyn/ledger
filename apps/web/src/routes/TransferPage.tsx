import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as schema from "@ledger/db/schema-sqlite";
import { listAccounts } from "@ledger/db/queries";
import { assertTransferValid, minorAmount } from "@ledger/domain";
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

export function TransferPage() {
  const navigate = useNavigate();
  const { db, ready, schedulePersist } = useLedgerDb();
  const [accounts, setAccounts] = useState<
    Awaited<ReturnType<typeof listAccounts>>
  >([]);
  const [fromId, setFromId] = useState<string | null>(null);
  const [toId, setToId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [occurredOn, setOccurredOn] = useState(todayLocalISODate());
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    if (!db) return;
    const acc = await listAccounts(db);
    setAccounts(acc);
    setFromId((prev) => prev ?? acc[0]?.id ?? null);
    setToId((prev) => {
      if (prev && acc.some((a) => a.id === prev)) return prev;
      return acc[1]?.id ?? acc[0]?.id ?? null;
    });
  }, [db]);

  useEffect(() => {
    if (!ready || !db) return;
    void reload();
  }, [ready, db, reload]);

  const save = async () => {
    if (!db) return;
    if (!fromId || !toId) {
      setErr("Pick both accounts.");
      return;
    }
    const major = Number.parseFloat(amount.replace(",", "."));
    if (!Number.isFinite(major) || major <= 0) {
      setErr("Enter a positive amount.");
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
      setErr(e instanceof Error ? e.message : String(e));
      return;
    }
    setSaving(true);
    setErr(null);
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
      schedulePersist();
      navigate("/accounts");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  if (!ready || !db) return null;

  return (
    <div className="mx-auto max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle>Transfer</CardTitle>
          <CardDescription>Between your accounts</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>From</Label>
            <div className="flex flex-wrap gap-2">
              {accounts.map((a) => (
                <Button
                  key={a.id}
                  type="button"
                  size="sm"
                  variant={fromId === a.id ? "default" : "outline"}
                  onClick={() => setFromId(a.id)}
                >
                  {a.emoji ?? "💳"} {a.name}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label>To</Label>
            <div className="flex flex-wrap gap-2">
              {accounts.map((a) => (
                <Button
                  key={a.id}
                  type="button"
                  size="sm"
                  variant={toId === a.id ? "default" : "outline"}
                  onClick={() => setToId(a.id)}
                >
                  {a.emoji ?? "💳"} {a.name}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="t-amt">Amount (KES)</Label>
            <Input
              id="t-amt"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="t-dt">Date</Label>
            <Input
              id="t-dt"
              value={occurredOn}
              onChange={(e) => setOccurredOn(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="t-note">Note (optional)</Label>
            <Input
              id="t-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Reason"
            />
          </div>

          {err ? (
            <p className={cn("text-sm text-destructive")} role="alert">
              {err}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void save()} disabled={saving}>
              Save transfer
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
