import { createFileRoute } from "@tanstack/react-router";
import { DashboardPageWrapper } from "~/components/dashboard/base";
import { requireAuth } from "~/server/auth";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/ui/table";
import { Button } from "~/components/ui/button";
import { useCustomer } from "autumn-js/react";
import { toast } from "sonner";
import { purchasingDisabled } from "~/lib/env";

function formatDate(ts: number) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toLocaleString();
  }
}

export const Route = createFileRoute("/dashboard/settings/usage-billing")({
  beforeLoad: async () => {
    await requireAuth();
  },
  component: Page,
});

function Page() {
  const rows = useQuery(api.usage.listRecent, { limit: 50 }) ?? [];
  const { openBillingPortal } = useCustomer();

  async function onOpenPortal() {
    if (purchasingDisabled) {
      return;
    }
    try {
      await openBillingPortal();
    } catch (err) {
      toast.error("Failed to open billing portal.");
    }
  }

  return (
    <DashboardPageWrapper>
      <div className="w-full overflow-auto">
        <div className="mx-auto max-w-5xl py-6 px-2 space-y-8">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold">Usage</h2>
            </div>
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader className="bg-muted">
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Operation</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Credits Used</TableHead>
                    <TableHead>Total Tokens Used</TableHead>
                    <TableHead>Model</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">No usage yet</TableCell>
                    </TableRow>
                  ) : (
                    rows.map((r) => (
                      <TableRow key={String(r._id)}>
                        <TableCell>{formatDate(r.createdAt)}</TableCell>
                        <TableCell>{r.operationType.replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase())}</TableCell>
                        <TableCell>{r.status}</TableCell>
                        <TableCell>{r.creditsUsed === 0 ? "-" : r.creditsUsed}</TableCell>
                        <TableCell>{r.tokensUsed ?? "-"}</TableCell>
                        <TableCell>{r.modelName ?? "-"}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold">Billing</h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={onOpenPortal} disabled={purchasingDisabled}>Open Billing Portal</Button>
            </div>
          </section>
        </div>
      </div>
    </DashboardPageWrapper>
  );
}
