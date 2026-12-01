import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  Building2,
  FlaskConical,
  ShieldAlert,
  Wifi,
} from "lucide-react";
import { Alert, Badge, Card, DemoBadge, StatCard } from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DataState } from "@/components/common/DataState";
import { hospitalService, platformService, securityService } from "@/services";
import type { Paginated, Hospital, ProviderIntegration, SecurityEvent, SystemHealth } from "@/types";
import { formatDateTime, formatRelativeTime } from "@/lib/format";

const HEALTH_TONES: Record<SystemHealth["overall"], { tone: "brand" | "amber" | "red"; label: string }> = {
  OPERATIONAL: { tone: "brand", label: "Operational" },
  DEGRADED: { tone: "amber", label: "Degraded" },
  OUTAGE: { tone: "red", label: "Outage" },
};

const SEVERITY_TONES: Record<SecurityEvent["severity"], "neutral" | "amber" | "red"> = {
  LOW: "neutral",
  MEDIUM: "amber",
  HIGH: "red",
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

interface OverviewBundle {
  hospitalPage: Paginated<Hospital>;
  integrations: ProviderIntegration[];
  events: SecurityEvent[];
  health: SystemHealth;
}

export function PlatformOverviewPage() {
  const [data, setData] = useState<OverviewBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      hospitalService.searchHospitals({ page: 1, pageSize: 100 }),
      platformService.getProviderIntegrations(),
      securityService.getSecurityEvents(),
      platformService.getSystemHealth(),
    ])
      .then(([hospitalPage, integrations, events, health]) => {
        if (!cancelled) setData({ hospitalPage, integrations, events, health });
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
        title="Platform overview"
        description="Directory integrity, integrations, demo labelling, roles and system health across MediBridge AI."
        actions={
          <Link to="/admin/platform/verification">
            <Badge tone="azure" icon={<ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />}>
              Review verification queue
            </Badge>
          </Link>
        }
      />

      <Alert tone="info" title="No clinical content in this workspace" className="mb-6">
        Platform administration covers directory listings, integrations, roles, sanitised security
        events and system health. Patient reports, assessments, appointment notes and any other
        clinical material are not accessible from this workspace — by design, not just by
        visibility.
      </Alert>

      <DataState
        loading={loading}
        error={error}
        data={data}
        onRetry={load}
        emptyTitle="No platform data yet"
        emptyDescription="Once the backend returns platform data, summary metrics will appear here."
        skeletonCount={5}
      >
        {(bundle) => {
          const { hospitalPage, integrations, events, health } = bundle;
          const verifiedCount = hospitalPage.items.filter(
            (h) => h.verificationStatus === "VERIFIED_DIRECTORY",
          ).length;
          const demoCount = hospitalPage.items.filter((h) => h.demoData).length;
          const activeIntegrations = integrations.filter(
            (i) => i.status === "CONNECTED" || i.status === "DEGRADED",
          ).length;
          const now = Date.now();
          const eventsThisWeek = events.filter(
            (e) => now - new Date(e.occurredAt).getTime() <= WEEK_MS,
          ).length;
          const recentEvents = [...events]
            .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())
            .slice(0, 5);
          const healthTone = HEALTH_TONES[health.overall];

          return (
            <div className="space-y-6">
              {/* Summary metrics — every value computed from the loaded service data */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                <StatCard
                  label="Directory records"
                  value={hospitalPage.total}
                  hint="Hospitals and clinics tracked"
                  icon={<Building2 className="h-5 w-5" aria-hidden="true" />}
                  tone="navy"
                />
                <StatCard
                  label="Verified listings"
                  value={verifiedCount}
                  hint="Checked against an authoritative source"
                  icon={<BadgeCheck className="h-5 w-5" aria-hidden="true" />}
                />
                <StatCard
                  label="Demonstration records"
                  value={demoCount}
                  hint="Labelled as demo across the app"
                  icon={<FlaskConical className="h-5 w-5" aria-hidden="true" />}
                  tone="amber"
                />
                <StatCard
                  label="Active integrations"
                  value={activeIntegrations}
                  hint={`Of ${integrations.length} tracked connections`}
                  icon={<Wifi className="h-5 w-5" aria-hidden="true" />}
                  tone="azure"
                />
                <StatCard
                  label="Security events (7 days)"
                  value={eventsThisWeek}
                  hint="Sanitised audit entries"
                  icon={<ShieldAlert className="h-5 w-5" aria-hidden="true" />}
                />
              </div>

              {/* System health summary strip */}
              <Link
                to="/admin/platform/health"
                className="card-hover flex flex-col gap-3 rounded-2xl border border-navy-100 bg-white p-5 shadow-card transition-shadow sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
                    <Activity className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-navy-500">System health</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-2">
                      <Badge tone={healthTone.tone}>{healthTone.label}</Badge>
                      <span className="text-xs text-navy-500">
                        Checked {formatRelativeTime(health.checkedAt)}
                      </span>
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                  View component status
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>

              {/* Recent sanitised security events */}
              <Card>
                <div className="flex items-center justify-between gap-3 border-b border-navy-100 px-5 py-4 sm:px-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-navy-900">Recent security events</h2>
                      <p className="mt-0.5 text-sm text-navy-500">
                        Sanitised summaries only — never clinical content or raw user text.
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/admin/platform/security"
                    className="shrink-0 text-sm font-semibold text-brand-700 hover:text-brand-800"
                  >
                    View all
                  </Link>
                </div>

                {recentEvents.length === 0 ? (
                  <p className="px-5 py-8 text-center text-sm text-navy-500 sm:px-6">
                    No security events have been recorded.
                  </p>
                ) : (
                  <ul className="divide-y divide-navy-100">
                    {recentEvents.map((event) => (
                      <li key={event.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone={SEVERITY_TONES[event.severity]}>{event.severity}</Badge>
                            <span className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                              {event.category.replace("_", " ")}
                            </span>
                            {event.demonstration && <DemoBadge />}
                          </div>
                          <p className="mt-1.5 text-sm leading-relaxed text-navy-700">{event.summary}</p>
                        </div>
                        <p className="shrink-0 text-xs text-navy-500" title={formatDateTime(event.occurredAt)}>
                          {formatRelativeTime(event.occurredAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          );
        }}
      </DataState>
    </div>
  );
}
