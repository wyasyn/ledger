import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  getTransactionById,
  listAccounts,
  listCategories,
} from "@ledger/db/queries";
import {
  deleteTransactionById,
  updateTransactionById,
} from "@ledger/db/mutations-sqlite";
import { assertTransactionAmount, minorAmount } from "@ledger/domain";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { cn } from "@/lib/utils";

export function TransactionEditPage() {
  const { id } = useParams<{ id: string }>();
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
  const [occurredOn, setOccurredOn] = useState("");
  const [accountId, setAccountId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    if (!db || !id) return;
    const row = await getTransactionById(db, id);
    if (!row) {
      setMissing(true);
      return;
    }
    const ty = row.type;
    setType(ty);
    setAmount(String(row.amountMinor / 100));
    setNote(row.note ?? "");
    setOccurredOn(row.occurredOn);
    setAccountId(row.accountId);
    setCategoryId(row.categoryId);

    const acc = await listAccounts(db);
    const cat = await listCategories(db, ty);
    setAccounts(acc);
    setCategories(cat);
    if (!acc.some((a) => a.id === row.accountId) && acc[0]) {
      setAccountId(acc[0].id);
    }
    if (!cat.some((c) => c.id === row.categoryId) && cat[0]) {
      setCategoryId(cat[0].id);
    }
  }, [db, id]);

  useEffect(() => {
    if (!ready || !db || !id) return;
    void load();
  }, [ready, db, id, load]);

  const save = async () => {
    if (!db || !id || !accountId) return;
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
    const t = new Date().toISOString();
    try {
      await updateTransactionById(db, id, {
        accountId,
        categoryId: categoryId ?? null,
        type,
        amountMinor: minor,
        occurredOn,
        note: note.trim() || null,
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

  const remove = async () => {
    if (!db || !id) return;
    try {
      await deleteTransactionById(db, id);
      schedulePersist();
      navigate("/transactions");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  };

  if (missing) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Missing</CardTitle>
          <CardDescription>This entry no longer exists.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link to="/transactions">Back</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!ready || !db) {
    return null;
  }

  return (
    <div className="mx-auto max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle>Edit entry</CardTitle>
          <CardDescription>Update or delete</CardDescription>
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
                  onClick={async () => {
                    setType(k);
                    setCategoryId(null);
                    const cat = await listCategories(db, k);
                    setCategories(cat);
                    setCategoryId(cat[0]?.id ?? null);
                  }}
                >
                  {k}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="e-amt">Amount (KES)</Label>
            <Input
              id="e-amt"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="e-dt">Date</Label>
            <Input
              id="e-dt"
              value={occurredOn}
              onChange={(e) => setOccurredOn(e.target.value)}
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
            <Label htmlFor="e-note">Note (optional)</Label>
            <Input
              id="e-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {err ? (
            <p className={cn("text-sm text-destructive")} role="alert">
              {err}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void save()} disabled={saving}>
              Save changes
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
            >
              Cancel
            </Button>
          </div>

          <Dialog>
            <DialogTrigger asChild>
              <Button type="button" variant="destructive">
                Delete entry
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete entry</DialogTitle>
                <DialogDescription>
                  This cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="gap-2">
                <Button type="button" variant="destructive" onClick={() => void remove()}>
                  Delete
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  );
}
