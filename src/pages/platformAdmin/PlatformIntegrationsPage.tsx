import { useCallback, useEffect, useState } from "react";
import { Building2, Plug, WifiOff } from "lucide-react";
import { Alert, Card, DemoBadge, IntegrationBadge, Table, type Column } from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DataState } from "@/components/common/DataState";
import { platformService } from "@/services";
import type { ProviderIntegration } from "@/types";
import { formatRelativeTime } from "@/lib/format";

export function PlatformIntegrationsPage() {
  const [integrations, setIntegrations] = useState<ProviderIntegration[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    platformService
      .getProviderIntegrations()
      .then((result) => {
        if (!cancelled) setIntegrations(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => load(), [load]);

  const columns: Column<ProviderIntegration>[] = [
    {
      key: "hospital",
      header: "Hospital",
      cell: (integration) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-navy-900">{integration.hospitalName}</span>
          {integration.demoData && <DemoBadge />}
        </div>
      ),
    },
    { key: "vendor", header: "Vendor", cell: (integration) => integration.vendor },
    {
      key: "status",
      header: "Status",
      cell: (integration) => <IntegrationBadge status={integration.status} />,
    },
    {
      key: "lastSync",
      header: "Last sync",
      cell: (integration) =>
        integration.lastSyncAt ? (
          <span title={integration.lastSyncAt}>{formatRelativeTime(integration.lastSyncAt)}</span>
        ) : (
          <span className="text-navy-400">Never synced</span>
        ),
      secondary: true,
    },
    {
      key: "detail",
      header: "Detail",
      cell: (integration) => <span className="text-navy-600">{integration.detail}</span>,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Provider integrations"
        description="Live booking connections to hospital systems, their vendors and sync health."
      />

      <Alert tone="info" title="Connecting a real provider" className="mb-6">
        Each connection requires backend configuration: vendor credentials, an approved
        data-sharing agreement and an allow-listed endpoint must be provisioned on the Spring Boot
        service before an integration can move to “connected”. Nothing in this prototype books
        against a live hospital system.
      </Alert>

      <DataState
        loading={loading}
        error={error}
        data={integrations}
        onRetry={load}
        emptyTitle="No integrations configured"
        emptyDescription="Provider connections will be listed here once the backend has integrations configured for the directory."
        emptyIcon={<Plug className="h-6 w-6" aria-hidden="true" />}
        skeletonCount={4}
      >
        {(items) => (
          <>
            <Table
              caption="Provider integrations with vendor, status and last sync"
              columns={columns}
              rows={items}
              rowKey={(integration) => integration.id}
            />

            <Card className="mt-6 flex items-start gap-3 border-amber-200 bg-amber-50 p-5 shadow-none">
              <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-amber-900">
                  No live provider connection in this build
                </p>
                <p className="mt-1 text-sm leading-relaxed text-amber-800">
                  Statuses shown here come from the prototype’s demonstration data and configuration
                  records. Demo integrations carry a badge, and booking slots are only ever surfaced
                  from a genuinely connected provider.
                </p>
                <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-amber-800">
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {items.length} integration record{items.length === 1 ? "" : "s"} tracked.
                </p>
              </div>
            </Card>
          </>
        )}
      </DataState>
    </div>
  );
}
