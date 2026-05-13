import {
  listAllTransactions,
  listAllTransfers,
} from "@ledger/db/queries";
import type { LedgerSqliteDb } from "@ledger/db/sqlite-db";
import { minorAmount, runningBalanceForAccount, toLedgerRows } from "@ledger/domain";

export async function balanceForAccount(
  db: LedgerSqliteDb,
  accountId: string,
) {
  const txs = await listAllTransactions(db);
  const trs = await listAllTransfers(db);
  const rows = toLedgerRows(txs, trs);
  return runningBalanceForAccount(accountId, rows);
}
