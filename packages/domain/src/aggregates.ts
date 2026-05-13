import { minorAmount, type MinorAmount } from "./money.js";

export type MonthKey = `${number}-${string}`; // YYYY-MM

export function monthKeyFromDate(isoDate: string): MonthKey {
  const [y, m] = isoDate.split("-");
  if (!y || !m || m.length !== 2) {
    throw new Error(`Invalid ISO date: ${isoDate}`);
  }
  return `${y}-${m}` as MonthKey;
}

export type CategorySpend = {
  categoryId: string;
  totalExpenseMinor: MinorAmount;
};

export type MonthlyOverview = {
  month: MonthKey;
  totalIncomeMinor: MinorAmount;
  totalExpenseMinor: MinorAmount;
  netMinor: MinorAmount;
};

import type { ParsedTransaction } from "./ledger.js";
import { addMinor, subtractMinor } from "./money.js";

export function monthlyOverview(
  month: MonthKey,
  transactions: ParsedTransaction[],
): MonthlyOverview {
  let income = minorAmount(0);
  let expense = minorAmount(0);
  for (const tx of transactions) {
    if (monthKeyFromDate(tx.occurredOn) !== month) continue;
    if (tx.type === "income") income = addMinor(income, tx.amountMinor);
    else expense = addMinor(expense, tx.amountMinor);
  }
  return {
    month,
    totalIncomeMinor: income,
    totalExpenseMinor: expense,
    netMinor: subtractMinor(income, expense),
  };
}

export function spendingByCategory(
  month: MonthKey,
  transactions: ParsedTransaction[],
): CategorySpend[] {
  const map = new Map<string, MinorAmount>();
  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    if (monthKeyFromDate(tx.occurredOn) !== month) continue;
    const cid = tx.categoryId ?? "uncategorized";
    const prev = map.get(cid) ?? minorAmount(0);
    map.set(cid, addMinor(prev, tx.amountMinor));
  }
  return [...map.entries()].map(([categoryId, totalExpenseMinor]) => ({
    categoryId,
    totalExpenseMinor,
  }));
}

export type MonthNetPoint = { month: MonthKey; netMinor: MinorAmount };

/** One net value per month present in the transaction list (chronological by month string). */
export function monthOverMonthNet(
  transactions: ParsedTransaction[],
): MonthNetPoint[] {
  const months = new Set<string>();
  for (const tx of transactions) {
    months.add(monthKeyFromDate(tx.occurredOn));
  }
  const sorted = [...months].sort();
  return sorted.map((m) => ({
    month: m as MonthKey,
    netMinor: monthlyOverview(m as MonthKey, transactions).netMinor,
  }));
}
