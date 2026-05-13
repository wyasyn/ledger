import { describe, expect, it } from "vitest";
import {
  monthlyOverview,
  monthKeyFromDate,
  spendingByCategory,
  toLedgerRows,
  runningBalanceForAccount,
  assertTransferValid,
} from "./index.js";
import { minorAmount } from "./money.js";
import type { ParsedTransaction, ParsedTransfer } from "./ledger.js";

const mkTx = (
  partial: Partial<ParsedTransaction> & Pick<ParsedTransaction, "id">,
): ParsedTransaction => ({
  accountId: "a1",
  categoryId: "c1",
  type: "expense",
  amountMinor: minorAmount(1000),
  occurredOn: "2026-01-15",
  createdAt: "2026-01-15T10:00:00Z",
  note: null,
  ...partial,
});

const mkTr = (
  partial: Partial<ParsedTransfer> & Pick<ParsedTransfer, "id">,
): ParsedTransfer => ({
  fromAccountId: "a1",
  toAccountId: "a2",
  amountMinor: minorAmount(500),
  occurredOn: "2026-01-10",
  createdAt: "2026-01-10T09:00:00Z",
  ...partial,
});

describe("monthKeyFromDate", () => {
  it("parses YYYY-MM", () => {
    expect(monthKeyFromDate("2026-03-01")).toBe("2026-03");
  });
});

describe("monthlyOverview", () => {
  it("sums income and expense for a month", () => {
    const txs: ParsedTransaction[] = [
      mkTx({
        id: "1",
        type: "income",
        amountMinor: minorAmount(10_000),
        occurredOn: "2026-02-01",
      }),
      mkTx({
        id: "2",
        type: "expense",
        amountMinor: minorAmount(3_000),
        occurredOn: "2026-02-28",
      }),
    ];
    const o = monthlyOverview("2026-02", txs);
    expect(o.totalIncomeMinor).toBe(10_000);
    expect(o.totalExpenseMinor).toBe(3_000);
    expect(o.netMinor).toBe(7_000);
  });
});

describe("ledger / transfers", () => {
  it("transfer moves balance between accounts", () => {
    const txs: ParsedTransaction[] = [
      mkTx({
        id: "1",
        accountId: "cash",
        type: "income",
        amountMinor: minorAmount(5000),
        occurredOn: "2026-01-01",
        createdAt: "2026-01-01T08:00:00Z",
      }),
    ];
    const trs: ParsedTransfer[] = [
      mkTr({
        id: "t1",
        fromAccountId: "cash",
        toAccountId: "bank",
        amountMinor: minorAmount(2000),
        occurredOn: "2026-01-02",
        createdAt: "2026-01-02T10:00:00Z",
      }),
    ];
    const rows = toLedgerRows(txs, trs);
    expect(runningBalanceForAccount("cash", rows)).toBe(3000);
    expect(runningBalanceForAccount("bank", rows)).toBe(2000);
  });

  it("rejects same-account transfer", () => {
    expect(() =>
      assertTransferValid(
        mkTr({
          id: "x",
          fromAccountId: "a",
          toAccountId: "a",
          amountMinor: minorAmount(100),
        }),
      ),
    ).toThrow();
  });
});

describe("spendingByCategory", () => {
  it("groups expenses", () => {
    const txs: ParsedTransaction[] = [
      mkTx({
        id: "1",
        categoryId: "food",
        type: "expense",
        amountMinor: minorAmount(100),
        occurredOn: "2026-03-05",
      }),
      mkTx({
        id: "2",
        categoryId: "food",
        type: "expense",
        amountMinor: minorAmount(200),
        occurredOn: "2026-03-06",
      }),
    ];
    const s = spendingByCategory("2026-03", txs);
    expect(s.find((x) => x.categoryId === "food")?.totalExpenseMinor).toBe(
      300,
    );
  });
});
