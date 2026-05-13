export type TransactionType = "income" | "expense";

export type AccountLedgerRow = {
  accountId: string;
  /** Positive = money in, negative = money out (for this account). */
  deltaMinor: import("./money.js").MinorAmount;
  /** ISO date yyyy-mm-dd for ordering */
  occurredOn: string;
  sortKey: string;
};

export type ParsedTransaction = {
  id: string;
  accountId: string;
  categoryId: string | null;
  type: TransactionType;
  amountMinor: import("./money.js").MinorAmount;
  occurredOn: string;
  createdAt: string;
  note: string | null;
};

export type ParsedTransfer = {
  id: string;
  fromAccountId: string;
  toAccountId: string;
  amountMinor: import("./money.js").MinorAmount;
  occurredOn: string;
  createdAt: string;
};

import { addMinor, minorAmount, negateMinor } from "./money.js";

function txSortKey(tx: ParsedTransaction): string {
  return `${tx.occurredOn}#${tx.createdAt}#tx#${tx.id}`;
}

function trSortKey(tr: ParsedTransfer): string {
  return `${tr.occurredOn}#${tr.createdAt}#tr#${tr.id}`;
}

/** Expand transactions and transfers into per-account ledger deltas. */
export function toLedgerRows(
  transactions: ParsedTransaction[],
  transfers: ParsedTransfer[],
): AccountLedgerRow[] {
  const rows: AccountLedgerRow[] = [];

  for (const tx of transactions) {
    const sk = txSortKey(tx);
    if (tx.type === "income") {
      rows.push({
        accountId: tx.accountId,
        deltaMinor: tx.amountMinor,
        occurredOn: tx.occurredOn,
        sortKey: sk,
      });
    } else {
      rows.push({
        accountId: tx.accountId,
        deltaMinor: negateMinor(tx.amountMinor),
        occurredOn: tx.occurredOn,
        sortKey: sk,
      });
    }
  }

  for (const tr of transfers) {
    const sk = trSortKey(tr);
    rows.push({
      accountId: tr.fromAccountId,
      deltaMinor: negateMinor(tr.amountMinor),
      occurredOn: tr.occurredOn,
      sortKey: sk,
    });
    rows.push({
      accountId: tr.toAccountId,
      deltaMinor: tr.amountMinor,
      occurredOn: tr.occurredOn,
      sortKey: sk,
    });
  }

  rows.sort((a, b) =>
    a.sortKey < b.sortKey ? -1 : a.sortKey > b.sortKey ? 1 : 0,
  );
  return rows;
}

export function runningBalanceForAccount(
  accountId: string,
  rows: AccountLedgerRow[],
): import("./money.js").MinorAmount {
  let bal = minorAmount(0);
  for (const r of rows) {
    if (r.accountId === accountId) {
      bal = addMinor(bal, r.deltaMinor);
    }
  }
  return bal;
}

export function assertTransferValid(tr: ParsedTransfer): void {
  if (tr.fromAccountId === tr.toAccountId) {
    throw new Error("Transfer must be between two different accounts");
  }
  if (tr.amountMinor <= 0) {
    throw new Error("Transfer amount must be positive");
  }
}

export function assertTransactionAmount(
  type: TransactionType,
  amountMinor: import("./money.js").MinorAmount,
): void {
  if (amountMinor <= 0) {
    throw new Error("Transaction amount must be positive");
  }
}
