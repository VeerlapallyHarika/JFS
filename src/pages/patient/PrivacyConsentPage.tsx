import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Bell,
  Database,
  FileLock2,
  Mail,
  MessageSquare,
  RefreshCw,
  Share2,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorState,
  SkeletonList,
  Toggle,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { useToast } from "@/context/ToastContext";
import { consentService, notificationService } from "@/services";
import type { ConsentRecord, ConsentType, NotificationPreferences } from "@/types";
import { formatDate, formatDateTime } from "@/lib/format";

const CONSENT_ICONS: Record<ConsentType, typeof Mail> = {
  REPORT_PROCESSING: FileLock2,
  SHARING_WITH_PROVIDER: Share2,
  EMAIL_REMINDERS: Mail,
  SMS_REMINDERS: Smartphone,
  ANALYTICS: BarChart3,
};

const STATUS_STYLES: Record<ConsentRecord["status"], { label: string; className: string }> = {
  GRANTED: { label: "Granted", className: "border-brand-200 bg-brand-50 text-brand-800" },
  REVOKED: { label: "Revoked", className: "border-red-200 bg-red-50 text-red-800" },
  PENDING: { label: "Not decided", className: "border-navy-200 bg-navy-50 text-navy-600" },
};

/**
 * Privacy and consent centre.
 *
 * Every data-sharing capability is opt-in and revocable. Withdrawing a consent
 * takes effect immediately for future sharing; it does not retroactively
 * recall documents already shared, which is stated plainly on the page.
 */
export function PrivacyConsentPage() {
  const toast = useToast();
  const [consents, setConsents] = useState<ConsentRecord[] | null>(null);
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [saving, setSaving] = useState<string | null>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      consentService.getMyConsents(),
      notificationService.getNotificationPreferences().catch(() => null),
    ])
      .then(([consentData, prefsData]) => {
        if (cancelled) return;
        setConsents(consentData);
        setPrefs(prefsData);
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

  async function onToggleConsent(record: ConsentRecord, granted: boolean) {
    setSaving(record.type);
    try {
      const updated = await consentService.setConsent(record.type, granted);
      setConsents((current) =>
        (current ?? []).map((c) => (c.id === updated.id ? updated : c)),
      );
      toast.success(
        granted ? "Consent granted" : "Consent withdrawn",
        granted
          ? "You can change this at any time."
          : "Future sharing of this type has been stopped.",
      );
    } catch (err) {
      toast.error("Could not update consent", err instanceof Error ? err.message : "Please try again.");
      load();
    } finally {
      setSaving(null);
    }
  }

  async function onTogglePreference(key: keyof NotificationPreferences, value: boolean) {
    if (!prefs) return;
    const previous = prefs;
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    try {
      const updated = await notificationService.updateNotificationPreferences(next);
      setPrefs(updated);
      toast.success("Notification preferences saved");
    } catch (err) {
      setPrefs(previous);
      toast.error(
        "Could not save preferences",
        err instanceof Error ? err.message : "Please try again.",
      );
    }
  }

  async function onToggleCategory(category: string, value: boolean) {
    if (!prefs) return;
    const previous = prefs;
    const next: NotificationPreferences = {
      ...prefs,
      categories: { ...prefs.categories, [category]: value },
    };
    setPrefs(next);
    try {
      const updated = await notificationService.updateNotificationPreferences(next);
      setPrefs(updated);
    } catch (err) {
      setPrefs(previous);
      toast.error("Could not save preferences", err instanceof Error ? err.message : "Please try again.");
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl">
        <SkeletonList count={4} />
      </div>
    );
  }

  if (error || !consents) {
    return (
      <div className="max-w-3xl">
        <ErrorState
          title="We could not load your consent settings"
          description={error instanceof Error ? error.message : "Something went wrong."}
          onRetry={load}
        />
      </div>
    );
  }

  const sharingRecord = consents.find((c) => c.type === "SHARING_WITH_PROVIDER");
  const sharingGranted = sharingRecord?.status === "GRANTED";

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Privacy and consent"
        description="You decide what is stored, what is shared, and how you are contacted. Every choice here can be changed later."
      />

      <div className="space-y-6">
        {/* Data handling summary */}
        <Card>
          <CardHeader
            title="How your information is handled"
            icon={<Database className="h-5 w-5" aria-hidden="true" />}
          />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: FileLock2,
                title: "Stored for you only",
                body: "Assessments, reports and profile details are visible to you, plus professionals you explicitly authorise.",
              },
              {
                icon: ShieldCheck,
                title: "Checked on every request",
                body: "Access decisions are made on the server. Frontend controls are a convenience, not the security boundary.",
              },
              {
                icon: Share2,
                title: "Shared only with consent",
                body: "A report reaches a hospital only when you grant the provider-sharing consent, and you can withdraw it.",
              },
              {
                icon: Bell,
                title: "Never over-stated",
                body: "Delivery statuses for email and SMS are shown exactly as the backend reports them.",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border border-navy-100 p-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-600">
                  <item.icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <p className="mt-3 text-sm font-semibold text-navy-900">{item.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-navy-600">{item.body}</p>
              </div>
            ))}
          </CardBody>
        </Card>

        {/* Consent toggles */}
        <Card>
          <CardHeader
            title="Your consents"
            description="Turn each capability on or off. Changes apply to future activity."
          />
          <CardBody className="divide-y divide-navy-100">
            {consents.map((record) => {
              const Icon = CONSENT_ICONS[record.type];
              const status = STATUS_STYLES[record.status];
              const granted = record.status === "GRANTED";
              const isSharing = record.type === "SHARING_WITH_PROVIDER";

              return (
                <div key={record.id} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-600">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-navy-900">
                          {record.description.split(".")[0]}
                        </p>
                        <span className={status.className + " inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold"}>
                          {status.label}
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-navy-600">
                        {record.description}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-navy-500">
                        <span>Policy version {record.policyVersion}</span>
                        {record.grantedAt && <span>Granted {formatDate(record.grantedAt)}</span>}
                        {record.revokedAt && <span>Withdrawn {formatDate(record.revokedAt)}</span>}
                      </div>
                      {isSharing && !granted && (
                        <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                          While this is off, you can still upload and view reports — they simply
                          cannot be shared with a hospital.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0">
                    <Toggle
                      label=""
                      description=""
                      checked={granted}
                      disabled={saving === record.type}
                      onChange={(next) => void onToggleConsent(record, next)}
                    />
                    <span className="sr-only">
                      {granted ? "Revoke" : "Grant"} consent: {record.description}
                    </span>
                  </div>
                </div>
              );
            })}
          </CardBody>
        </Card>

        {!sharingGranted && (
          <Alert tone="info" title="Withdrawing consent is not retroactive">
            <p className="leading-relaxed">
              Turning off a consent stops future sharing of that type. It does not recall a
              document that a hospital already received — for that, contact the hospital directly
              and request deletion under their records policy.
            </p>
          </Alert>
        )}

        {/* Notification preferences */}
        {prefs && (
          <Card>
            <CardHeader
              title="Notification preferences"
              description="Choose how you would like to hear about bookings and reminders."
              icon={<Bell className="h-5 w-5" aria-hidden="true" />}
            />
            <CardBody>
              <div className="divide-y divide-navy-100">
                <Toggle
                  label={
                    <span className="inline-flex items-center gap-2">
                      <Mail className="h-4 w-4 text-navy-500" aria-hidden="true" />
                      Email notifications
                    </span>
                  }
                  description="Booking updates and reminders by email."
                  checked={prefs.emailEnabled}
                  onChange={(value) => void onTogglePreference("emailEnabled", value)}
                />
                <Toggle
                  label={
                    <span className="inline-flex items-center gap-2">
                      <Smartphone className="h-4 w-4 text-navy-500" aria-hidden="true" />
                      SMS notifications
                    </span>
                  }
                  description="Booking updates and reminders by text message."
                  checked={prefs.smsEnabled}
                  onChange={(value) => void onTogglePreference("smsEnabled", value)}
                />
                <Toggle
                  label={
                    <span className="inline-flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-navy-500" aria-hidden="true" />
                      In-app notifications
                    </span>
                  }
                  description="Always shown in your notification centre."
                  checked={true}
                  disabled
                  onChange={() => undefined}
                />
              </div>

              <div className="mt-5">
                <p className="text-sm font-semibold text-navy-900">What you are notified about</p>
                <div className="mt-2 divide-y divide-navy-100">
                  {Object.entries(prefs.categories).map(([category, enabled]) => (
                    <Toggle
                      key={category}
                      label={category.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}
                      checked={enabled}
                      onChange={(value) => void onToggleCategory(category, value)}
                    />
                  ))}
                </div>
              </div>

              <p className="mt-5 text-xs leading-relaxed text-navy-500">
                Reminders are sent approximately {prefs.reminderHoursBefore} hours before an
                appointment. Delivery is confirmed by the backend — where it is not configured,
                you will see “Queued” or “Not applicable” rather than a delivery claim.
              </p>
            </CardBody>
          </Card>
        )}

        {/* Audit trail */}
        <Card>
          <CardHeader
            title="Your assessment audit history"
            description="Security-relevant events relating to your own records."
            icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
            actions={
              <Button size="sm" variant="outline" onClick={load} iconLeft={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>
                Refresh
              </Button>
            }
          />
          <CardBody>
            <AuditTrail />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

/** Lazily-loaded audit trail so the main consent view renders immediately. */
function AuditTrail() {
  const [events, setEvents] = useState<Awaited<ReturnType<typeof consentService.getMyConsents>> | null>(null);
  const [rows, setRows] = useState<
    Array<{ id: string; occurredAt: string; summary: string; outcome: string }> | null
  >(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    setState("loading");

    import("@/services/securityService")
      .then(({ getAssessmentAuditTrail }) => getAssessmentAuditTrail())
      .then((data) => {
        if (cancelled) return;
        setRows(
          data.map((event) => ({
            id: event.id,
            occurredAt: event.occurredAt,
            summary: event.summary,
            outcome: event.outcome,
          })),
        );
        setState("ready");
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (state === "loading") return <SkeletonList count={2} />;
  if (state === "error") return <ErrorState title="We could not load your audit history" />;

  if (!rows || rows.length === 0) {
    return <p className="text-sm text-navy-600">No audit events have been recorded for your records.</p>;
  }

  return (
    <ol className="space-y-3">
      {rows.map((row) => (
        <li key={row.id} className="flex items-start justify-between gap-4 rounded-xl border border-navy-100 p-3">
          <div className="min-w-0">
            <p className="text-sm text-navy-800">{row.summary}</p>
            <p className="mt-1 text-xs text-navy-500">{formatDateTime(row.occurredAt)}</p>
          </div>
          <Badge tone="neutral">{row.outcome.toLowerCase()}</Badge>
        </li>
      ))}
    </ol>
  );
}
