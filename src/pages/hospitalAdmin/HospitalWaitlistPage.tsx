import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Hourglass, XCircle, RotateCcw } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DemoBadge,
  Dialog,
  FormField,
  Table,
  Textarea,
  WaitlistStatusBadge,
  SkeletonList,
  type Column,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DataState } from "@/components/common/DataState";
import { waitlistService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import type { WaitlistEntry } from "@/types";
import { formatDate } from "@/lib/format";

const FALLBACK_HOSPITAL_ID = "hosp-demo-001";

const COLUMNS: Array<Column<WaitlistEntry>> = [
  {
    key: "specialty",
    header: "Specialty",
    cell: (entry) => (
      <div className="flex flex-col gap-1">
        <span className="font-semibold text-navy-900">{entry.specialty}</span>
        {entry.demoData && <DemoBadge className="self-start" />}
      </div>
    ),
  },
  {
    key: "doctor",
    header: "Doctor",
    cell: (entry) => entry.doctorName ?? "Any available doctor",
  },
  {
    key: "dates",
    header: "Preferred dates",
    cell: (entry) =>
      `${formatDate(entry.preferredDateRange.from)} – ${formatDate(entry.preferredDateRange.to)}`,
  },
  {
    key: "bands",
    header: "Preferred time bands",
    secondary: true,
    cell: (entry) => (
      <div className="flex flex-wrap justify-end gap-1.5 sm:justify-start">
        {entry.preferredTimeBands.map((band) => (
          <Badge key={band} tone="azure">
            {band}
          </Badge>
        ))}
      </div>
    ),
  },
  {
    key: "position",
    header: "Position",
    cell: (entry) => entry.position ?? "—",
  },
  {
    key: "status",
    header: "Status",
    cell: (entry) => <WaitlistStatusBadge status={entry.status} />,
  },
  {
    key: "created",
    header: "Joined",
    secondary: true,
    cell: (entry) => formatDate(entry.createdAt),
  },
];

export function HospitalWaitlistPage() {
  const { user } = useAuth();
  const toast = useToast();
  const hospitalId = user?.hospitalId ?? FALLBACK_HOSPITAL_ID;

  const [entries, setEntries] = useState<WaitlistEntry[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [declineDialogOpen, setDeclineDialogOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<WaitlistEntry | null>(null);
  const [declineReason, setDeclineReason] = useState("");

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    waitlistService
      .getMyWaitlist()
      .then((all) => {
        // The service returns the signed-in patient's view; narrow it to this hospital.
        if (!cancelled) setEntries(all.filter((entry) => entry.hospitalId === hospitalId));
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
  }, [hospitalId]);

  useEffect(() => load(), [load]);

  const handleOfferSlot = async (entry: WaitlistEntry) => {
    setActionLoadingId(entry.id);
    try {
      await waitlistService.updateWaitlistStatus(entry.id, "OFFERED");
      toast.success(
        "Slot offered",
        `Patient notified of available opening for ${entry.specialty}.`,
      );
      load();
    } catch (err) {
      toast.error(
        "Action failed",
        err instanceof Error ? err.message : "Unable to offer slot.",
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRevokeOffer = async (entry: WaitlistEntry) => {
    setActionLoadingId(entry.id);
    try {
      await waitlistService.updateWaitlistStatus(entry.id, "WAITING");
      toast.info("Offer revoked", "Entry returned to waiting queue.");
      load();
    } catch (err) {
      toast.error(
        "Action failed",
        err instanceof Error ? err.message : "Unable to revoke offer.",
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmDecline = async () => {
    if (!selectedEntry) return;
    setActionLoadingId(selectedEntry.id);
    try {
      await waitlistService.updateWaitlistStatus(
        selectedEntry.id,
        "CANCELLED",
        declineReason.trim() || undefined,
      );
      toast.success("Waitlist entry declined", "The entry has been cancelled and patient notified.");
      setDeclineDialogOpen(false);
      setSelectedEntry(null);
      setDeclineReason("");
      load();
    } catch (err) {
      toast.error(
        "Action failed",
        err instanceof Error ? err.message : "Unable to decline entry.",
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const tableColumns = useMemo<Array<Column<WaitlistEntry>>>(() => {
    return [
      ...COLUMNS,
      {
        key: "actions",
        header: "Actions",
        cell: (entry) => {
          const isActing = actionLoadingId === entry.id;
          if (entry.status === "WAITING") {
            return (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  disabled={isActing}
                  loading={isActing}
                  iconLeft={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => handleOfferSlot(entry)}
                >
                  Offer slot
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isActing}
                  iconLeft={<XCircle className="h-4 w-4 text-red-500" aria-hidden="true" />}
                  onClick={() => {
                    setSelectedEntry(entry);
                    setDeclineReason("");
                    setDeclineDialogOpen(true);
                  }}
                >
                  Decline
                </Button>
              </div>
            );
          }
          if (entry.status === "OFFERED") {
            return (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isActing}
                  loading={isActing}
                  iconLeft={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => handleRevokeOffer(entry)}
                >
                  Revoke offer
                </Button>
              </div>
            );
          }
          return <span className="text-xs text-navy-400">None</span>;
        },
      },
    ];
  }, [actionLoadingId]);

  const summary = useMemo(() => {
    if (!entries) return null;
    const waiting = entries.filter((entry) => entry.status === "WAITING").length;
    const offered = entries.filter((entry) => entry.status === "OFFERED").length;
    return { total: entries.length, waiting, offered };
  }, [entries]);

  return (
    <div>
      <PageHeader
        title="Patient waitlist"
        description="Patients waiting for an opening at this hospital, ordered by their preferred dates and times."
      />

      <Card>
        <CardHeader
          title="Waitlist entries"
          description="Positions and statuses come from the waitlist service — offer statuses update as patients respond."
          icon={<Hourglass className="h-5 w-5" aria-hidden="true" />}
        />
        <CardBody>
          <DataState
            loading={loading}
            error={error}
            data={entries}
            onRetry={load}
            emptyTitle="No one is waiting"
            emptyDescription="When patients join a waitlist for this hospital, their entries will appear here with preferred dates and time bands."
            loadingFallback={<SkeletonList count={4} />}
          >
            {(items) => (
              <div className="space-y-4">
                {summary && (
                  <p className="text-sm text-navy-600" role="status" aria-live="polite">
                    {summary.total} entr{summary.total === 1 ? "y" : "ies"} · {summary.waiting}{" "}
                    waiting · {summary.offered} opening offered
                  </p>
                )}
                <Table
                  caption="Waitlist entries for this hospital"
                  columns={tableColumns}
                  rows={items}
                  rowKey={(entry) => entry.id}
                />
              </div>
            )}
          </DataState>
        </CardBody>
      </Card>

      <Dialog
        open={declineDialogOpen}
        onClose={() => {
          if (!actionLoadingId) {
            setDeclineDialogOpen(false);
            setSelectedEntry(null);
          }
        }}
        title="Decline waitlist request"
        description={
          selectedEntry
            ? `Decline waitlist entry for ${selectedEntry.specialty} (${selectedEntry.doctorName ?? "Any doctor"}).`
            : undefined
        }
        busy={!!actionLoadingId}
        footer={
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              disabled={!!actionLoadingId}
              onClick={() => {
                setDeclineDialogOpen(false);
                setSelectedEntry(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={!!actionLoadingId}
              onClick={handleConfirmDecline}
            >
              Confirm decline
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-navy-600">
            Declining this waitlist request will cancel the entry and notify the patient.
          </p>
          <FormField
            label="Reason for declining (optional)"
            htmlFor="decline-reason"
            hint="Surfaced to the patient in their notification."
          >
            <Textarea
              id="decline-reason"
              placeholder="e.g. Specialty clinic operating at maximum emergency capacity."
              rows={3}
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
            />
          </FormField>
        </div>
      </Dialog>
    </div>
  );
}
