import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/AppShell";
import { DbProvider } from "@/lib/db-context";
import { AccountNewPage } from "@/routes/AccountNewPage";
import { AccountsPage } from "@/routes/AccountsPage";
import { DashboardPage } from "@/routes/DashboardPage";
import { SettingsPage } from "@/routes/SettingsPage";
import { TransactionEditPage } from "@/routes/TransactionEditPage";
import { TransactionNewPage } from "@/routes/TransactionNewPage";
import { TransactionsPage } from "@/routes/TransactionsPage";
import { TransferPage } from "@/routes/TransferPage";

export function App() {
  return (
    <DbProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            <Route path="transactions" element={<TransactionsPage />} />
            <Route path="transactions/new" element={<TransactionNewPage />} />
            <Route
              path="transactions/:id"
              element={<TransactionEditPage />}
            />
            <Route path="accounts" element={<AccountsPage />} />
            <Route path="accounts/new" element={<AccountNewPage />} />
            <Route path="transfer" element={<TransferPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </DbProvider>
  );
}
