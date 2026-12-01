import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, FlaskConical, ShieldCheck } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  DemoBadge,
  FormField,
  Select,
  Toggle,
  VerificationBadge,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DataState } from "@/components/common/DataState";
import { hospitalService, platformService } from "@/services";
import type { Hospital, VerificationStatus } from "@/types";
import { formatDate } from "@/lib/format";
import { useToast } from "@/context/ToastContext";

const STATUS_OPTIONS: Array<{ value: VerificationStatus; label: string }> = [
  { value: "VERIFIED_DIRECTORY", label: "Verified against directory source" },
  { value: "VERIFICATION_PENDING", label: "Verification pending" },
  { value: "UNVERIFIED", label: "Not yet verified" },
  { value: "DEMONSTRATION_RECORD", label: "Demonstration record" },
];

/** Draft verification selection per hospital, seeded from the loaded record. */
function buildDrafts(hospitals: Hospital[]): Record<string, VerificationStatus> {
  const drafts: Record<string, VerificationStatus> = {};
  for (const hospital of hospitals) drafts[hospital.id] = hospital.verificationStatus;
  return drafts;
}

export function PlatformVerificationPage() {
  const toast = useToast();

  const [hospitals, setHospitals] = useState<Hospital[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [drafts, setDrafts] = useState<Record<string, VerificationStatus>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    hospitalService
      .searchHospitals({ page: 1, pageSize: 100 })
      .then((result) => {
        if (cancelled) return;
        setHospitals(result.items);
        setDrafts(buildDrafts(result.items));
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

  async function saveVerification(hospital: Hospital) {
    const next = drafts[hospital.id] ?? hospital.verificationStatus;
    if (next === hospital.verificationStatus) {
      toast.info("No change to save", `${hospital.name} is already set to that status.`);
      return;
    }

    setSavingId(hospital.id);
    try {
      const updated = await platformService.setHospitalVerification(hospital.id, next);
      setHospitals((current) =>
        current ? current.map((h) => (h.id === updated.id ? updated : h)) : current,
      );
      setDrafts((current) => ({ ...current, [hospital.id]: updated.verificationStatus }));
      toast.success(
        "Verification status updated",
        `${hospital.name} is now “${STATUS_OPTIONS.find((o) => o.value === updated.verificationStatus)?.label ?? updated.verificationStatus}”.`,
      );
    } catch (err) {
      toast.error(
        "We could not update that listing",
        err instanceof Error ? err.message : "Please try again.",
      );
    } finally {
      setSavingId(null);
    }
  }

  async function toggleDemoLabel(hospital: Hospital, demoData: boolean) {
    setSavingId(hospital.id);
    try {
      const updated = await platformService.setHospitalDemoLabel(hospital.id, demoData);
      setHospitals((current) =>
        current ? current.map((h) => (h.id === updated.id ? updated : h)) : current,
      );
      setDrafts((current) => ({ ...current, [hospital.id]: updated.verificationStatus }));
      toast.success(
        demoData ? "Marked as demonstration record" : "Demonstration label removed",
        `${hospital.name} is now labelled as ${demoData ? "demonstration data" : "a regular listing"} everywhere in the app.`,
      );
    } catch (err) {
      toast.error(
        "We could not change the demonstration label",
        err instanceof Error ? err.message : "Please try again.",
      );
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Provider verification"
        description="Check directory listings against authoritative sources and apply demonstration labels."
      />

      <Alert tone="info" title="What verification means" className="mb-6">
        Verification records whether a listing was checked against an authoritative source such as
        an official hospital website or a public registry — it is not a quality endorsement.
        Listings that have not been checked stay labelled as unverified everywhere in the app, and
        demonstration records are always shown with a “Demonstration data” badge.
      </Alert>

      <DataState
        loading={loading}
        error={error}
        data={hospitals}
        onRetry={load}
        emptyTitle="No listings to review"
        emptyDescription="Once hospitals are added to the directory, they will appear here for verification."
        emptyIcon={<ShieldCheck className="h-6 w-6" aria-hidden="true" />}
        skeletonCount={5}
      >
        {(items) => (
          <ul className="space-y-4" role="list">
            {items.map((hospital) => {
              const busy = savingId === hospital.id;
              const draft = drafts[hospital.id] ?? hospital.verificationStatus;
              const dirty = draft !== hospital.verificationStatus;

              return (
                <li key={hospital.id}>
                  <Card className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-semibold text-navy-900">{hospital.name}</h2>
                          {hospital.demoData && <DemoBadge />}
                        </div>
                        <p className="mt-1 text-sm text-navy-500">
                          {hospital.locality}, {hospital.city} · Source: {hospital.dataSource} ·
                          Last verified {formatDate(hospital.lastVerifiedAt)}
                        </p>
                      </div>
                      <VerificationBadge status={hospital.verificationStatus} />
                    </div>

                    <div className="mt-4 grid gap-4 border-t border-navy-100 pt-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                      <FormField
                        label="Verification status"
                        htmlFor={`verification-${hospital.id}`}
                        hint="Set after checking the listing against an authoritative source."
                      >
                        <Select
                          id={`verification-${hospital.id}`}
                          value={draft}
                          disabled={busy}
                          onChange={(event) =>
                            setDrafts((current) => ({
                              ...current,
                              [hospital.id]: event.target.value as VerificationStatus,
                            }))
                          }
                        >
                          {STATUS_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </Select>
                      </FormField>
                      <Button
                        onClick={() => saveVerification(hospital)}
                        disabled={busy || !dirty}
                        loading={busy}
                        loadingText="Saving…"
                        iconLeft={<BadgeCheck className="h-4 w-4" aria-hidden="true" />}
                      >
                        Save status
                      </Button>
                    </div>

                    <div className="mt-2 border-t border-navy-100 pt-1">
                      <Toggle
                        label="Demonstration record"
                        description="Label this listing as demonstration data. The badge appears on every surface that shows it, and the verification status is reset accordingly."
                        checked={hospital.demoData}
                        disabled={busy}
                        onChange={(checked) => toggleDemoLabel(hospital, checked)}
                      />
                    </div>

                    <p className="mt-1 flex items-center gap-1.5 text-xs text-navy-400">
                      <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                      Draft status:{" "}
                      <Badge tone={dirty ? "amber" : "neutral"}>
                        {dirty ? "Unsaved change" : "Saved"}
                      </Badge>
                    </p>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </DataState>
    </div>
  );
}
