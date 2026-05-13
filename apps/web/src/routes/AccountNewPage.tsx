import { useState } from "react";
import { useNavigate } from "react-router-dom";
import * as schema from "@ledger/db/schema-sqlite";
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
import { newId } from "@/lib/ids";
import { cn } from "@/lib/utils";

const types = ["cash", "mobile_money", "bank"] as const;

export function AccountNewPage() {
  const navigate = useNavigate();
  const { db, ready, schedulePersist } = useLedgerDb();
  const [name, setName] = useState("");
  const [type, setType] = useState<(typeof types)[number]>("cash");
  const [emoji, setEmoji] = useState("💵");
  const [color, setColor] = useState("#38bdf8");
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!db) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setErr("Give this account a short name.");
      return;
    }
    setSaving(true);
    setErr(null);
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
          <CardTitle>New account</CardTitle>
          <CardDescription>Cash, mobile money, or bank</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="nm">Name</Label>
            <Input
              id="nm"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. M-Pesa Personal"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Kind</Label>
            <div className="flex flex-wrap gap-2">
              {types.map((k) => (
                <Button
                  key={k}
                  type="button"
                  size="sm"
                  variant={type === k ? "default" : "outline"}
                  onClick={() => setType(k)}
                  className="capitalize"
                >
                  {k.replace("_", " ")}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="em">Emoji tag</Label>
            <Input
              id="em"
              value={emoji}
              onChange={(e) => setEmoji(e.target.value)}
              placeholder="💵"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="cl">Colour (hex)</Label>
            <Input
              id="cl"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              autoCapitalize="none"
              placeholder="#38bdf8"
            />
          </div>

          {err ? (
            <p className={cn("text-sm text-destructive")} role="alert">
              {err}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void save()} disabled={saving}>
              Create account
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
