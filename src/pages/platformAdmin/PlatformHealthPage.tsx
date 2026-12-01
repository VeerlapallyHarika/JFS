import { useCallback, useEffect, useState } from "react";
import { Activity, Info, RefreshCw } from "lucide-react";
import { Alert, Badge, Button, Card } from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DataState } from "@/components/common/DataState";
import { platformService } from "@/services";
import type { SystemHealth } from "@/types";
import { formatDateTime } from "@/lib/format";

type ComponentStatus = SystemHealth["components"][number]["status"];

const OVERALL_STYLES: Record<SystemHealth["overall"], { tone: "brand" | "amber" | "red"; label: string }> = {
  OPERATIONAL: { tone: "brand", label: "Operational" },
  DEGRADED: { tone: "amber", label: "Degraded" },
  OUTAGE: { tone: "red", label: "Outage" },
};

const COMPONENT_STYLES: Record<ComponentStatus, { tone: "brand" | "amber" | "red" | "neutral"; label: string }> = {
  OPERATIONAL: { tone: "brand", label: "Operational" },
  DEGRADED: { tone: "amber", label: "Degraded" },
  OUTAGE: { tone: "red", label: "Outage" },
  NOT_CONFIGURED: { tone: "neutral", label: "Not configured" },
};

export function PlatformHealthPage() {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    platformService
      .getSystemHealth()
      .then((result) => {
        if (!cancelled) setHealth(result);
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

  return (
    <div>
      <PageHeader
        title="System health"
        description="Status of each platform component, refreshed on demand."
        actions={
          <Button
            variant="outline"
            onClick={load}
            disabled={loading}
            loading={loading}
            loadingText="Refreshing…"
            iconLeft={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Refresh
          </Button>
        }
      />

      <Alert tone="info" title="Why most components show “Not configured”" className="mb-6">
        <p>
          The Spring Boot backend is not deployed in this build, so services such as the hospital
          directory API, provider integrations, notifications and the security layer report as{" "}
          <strong>NOT_CONFIGURED</strong> rather than failing. Data shown across the app comes from
          the local demonstration dataset. Component statuses will become live once the backend is
          deployed and configured.
        </p>
      </Alert>

      <DataState
        loading={loading}
        error={error}
        data={health}
        onRetry={load}
        emptyTitle="No health data available"
        emptyDescription="The system health endpoint did not return any components. Try refreshing."
        emptyIcon={<Activity className="h-6 w-6" aria-hidden="true" />}
        skeletonCount={4}
      >
        {(status) => {
          const overall = OVERALL_STYLES[status.overall];

          return (
            <div className="space-y-6">
              {/* Overall status banner */}
              <Card
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                role="status"
                aria-live="polite"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
                    <Activity className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-navy-500">Overall status</p>
                    <p className="mt-0.5 text-lg font-bold tracking-tight text-navy-900">
                      {overall.label}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-navy-500">Last checked {formatDateTime(status.checkedAt)}</p>
              </Card>

              {/* Component list */}
              <div>
                <h2 className="mb-3 text-base font-semibold text-navy-900">Components</h2>
                <ul className="space-y-3">
                  {status.components.map((component) => {
                    const style = COMPONENT_STYLES[component.status];
                    return (
                      <li key={component.id}>
                        <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <p className="font-semibold text-navy-900">{component.name}</p>
                            <p className="mt-1 text-sm leading-relaxed text-navy-600">
                              {component.detail}
                            </p>
                          </div>
                          <Badge
                            tone={style.tone}
                            icon={
                              component.status === "NOT_CONFIGURED" ? (
                                <Info className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : undefined
                            }
                            className="shrink-0"
                          >
                            {style.label}
                          </Badge>
                        </Card>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          );
        }}
      </DataState>
    </div>
  );
}
