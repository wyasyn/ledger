import { randomUUID } from "expo-crypto";
import type { MonthKey } from "@ledger/domain";

export function newId(): string {
  return randomUUID();
}

/** Today as yyyy-mm-dd in local calendar. */
export function todayLocalISODate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Current month as yyyy-mm */
export function currentMonthPrefix(): MonthKey {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}` as MonthKey;
}
