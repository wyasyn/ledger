import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function SettingsPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-bold">Ledger</h1>
      <p className="text-muted-foreground">
        This build is offline-first. All finance data stays in your browser
        (IndexedDB + local SQLite via sql.js). No network is required for
        day-to-day use.
      </p>
      <Card>
        <CardHeader>
          <CardTitle>Cloud sync</CardTitle>
          <CardDescription>Optional backend</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Sync with the Ledger API is not wired yet. Your local ledger remains
          the source of truth. The API currently exposes only a health check.
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Testing offline</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Use DevTools to set the browser offline, then create accounts,
          transactions, and transfers. Reload the page — data should persist
          from IndexedDB.
        </CardContent>
      </Card>
    </div>
  );
}
