import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, CheckCircle2, ChevronRight, XCircle } from "lucide-react";
import {
  AppointmentStatusBadge,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DemoBadge,
  Dialog,
  EmptyState,
  FormField,
  Pagination,
  SkeletonList,
  Table,
  Tabs,
  Textarea,
  type Column,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DataState } from "@/components/common/DataState";
import { appointmentService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import type { Appointment, AppointmentStatus } from "@/types";
import { formatDateTime, formatRelativeTime } from "@/lib/format";

const FALLBACK_HOSPITAL_ID = "hosp-demo-001";
const PAGE_SIZE = 10;

interface StatusTab {
  id: string;
  label: string;
  status?: AppointmentStatus;
}

const TABS: StatusTab[] = [
  { id: "ALL", label: "All" },
  { id: "PENDING", label: "Pending", status: "PENDING" },
  { id: "CONFIRMED", label: "Confirmed", status: "CONFIRMED" },
  { id: "CANCELLED", label: "Cancelled", status: "CANCELLED" },
  { id: "COMPLETED", label: "Completed", status: "COMPLETED" },
  { id: "WAITLISTED", label: "Waitlisted", status: "WAITLISTED" },
];

const CONSULTATION_LABELS: Record<Appointment["consultationType"], string> = {
  IN_PERSON: "In person",
  VIDEO: "Video",
};

const CHANNEL_LABELS: Record<Appointment["bookingChannel"], string> = {
  LIVE_INTEGRATION: "Live integration",
  EXTERNAL_REFERRAL: "External referral",
  DEMONSTRATION: "Demonstration",
};

export function HospitalAppointmentsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const hospitalId = user?.hospitalId ?? FALLBACK_HOSPITAL_ID;

  const [appointments, setAppointments] = useState<Appointment[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [activeTab, setActiveTab] = useState("ALL");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    appointmentService
      .getAllAppointments({ hospitalId, pageSize: 200 })
      .then((result) => {
        if (!cancelled) setAppointments(result.items);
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

  async function handleStatusChange(status: AppointmentStatus, notes?: string) {
    if (!selectedId) return;
    setActionLoading(true);
    try {
      const updated = await appointmentService.updateAppointmentStatus(selectedId, status, notes);
      setAppointments((prev) =>
        prev ? prev.map((a) => (a.id === updated.id ? updated : a)) : prev,
      );
      toast.success(
        "Appointment updated",
        `Booking ${updated.reference} set to ${status.toLowerCase()}.`,
      );
      if (status === "CANCELLED") {
        setCancelModalOpen(false);
        setCancelReason("");
      }
    } catch (err) {
      toast.error(
        "Action failed",
        err instanceof Error ? err.message : "Could not update appointment status.",
      );
    } finally {
      setActionLoading(false);
    }
  }

  const tabItems = useMemo(
    () =>
      TABS.map((tab) => ({
        id: tab.id,
        label: tab.label,
        count: appointments
          ? tab.status
            ? appointments.filter((a) => a.status === tab.status).length
            : appointments.length
          : undefined,
      })),
    [appointments],
  );

  const filtered = useMemo(() => {
    if (!appointments) return [];
    const tab = TABS.find((t) => t.id === activeTab);
    return tab?.status ? appointments.filter((a) => a.status === tab.status) : appointments;
  }, [appointments, activeTab]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const selected = useMemo(
    () => appointments?.find((a) => a.id === selectedId) ?? null,
    [appointments, selectedId],
  );

  function changeTab(id: string) {
    setActiveTab(id);
    setPage(1);
    setSelectedId(null);
  }

  const columns: Array<Column<Appointment>> = [
    {
      key: "reference",
      header: "Reference",
      cell: (appointment) => (
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setSelectedId(appointment.id)}
            className="text-left font-semibold text-navy-900 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            {appointment.reference}
          </button>
          {appointment.demoData && <DemoBadge className="self-start" />}
        </div>
      ),
    },
    {
      key: "patient",
      header: "Patient",
      cell: (appointment) => appointment.patientName ?? "Not disclosed",
    },
    {
      key: "doctor",
      header: "Doctor",
      cell: (appointment) => appointment.doctorName ?? "Any available doctor",
    },
    {
      key: "specialty",
      header: "Specialty",
      secondary: true,
      cell: (appointment) => appointment.specialty,
    },
    {
      key: "start",
      header: "Date & time",
      cell: (appointment) => formatDateTime(appointment.start),
    },
    {
      key: "consultationType",
      header: "Consultation",
      secondary: true,
      cell: (appointment) => CONSULTATION_LABELS[appointment.consultationType],
    },
    {
      key: "status",
      header: "Status",
      cell: (appointment) => <AppointmentStatusBadge status={appointment.status} />,
    },
    {
      key: "channel",
      header: "Booking channel",
      secondary: true,
      cell: (appointment) => (
        <Badge tone={appointment.bookingChannel === "DEMONSTRATION" ? "amber" : "neutral"}>
          {CHANNEL_LABELS[appointment.bookingChannel]}
        </Badge>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Appointments"
        description="Every booking recorded for this hospital, with the status returned by the service."
      />

      <Tabs
        label="Filter appointments by status"
        items={tabItems}
        active={activeTab}
        onChange={changeTab}
        className="mb-6"
      />

      <DataState
        loading={loading}
        error={error}
        data={appointments}
        onRetry={load}
        emptyTitle="No appointments yet"
        emptyDescription="Bookings for this hospital will appear here as patients request them through discovery or the platform."
        loadingFallback={<SkeletonList count={6} />}
      >
        {() =>
          filtered.length === 0 ? (
            <EmptyState
              title={`No ${TABS.find((t) => t.id === activeTab)?.label.toLowerCase()} appointments`}
              description="No bookings match this status filter right now. Switch tabs to see other bookings."
            />
          ) : (
            <div className="space-y-6">
              <div>
                <p className="mb-3 text-sm text-navy-600" role="status" aria-live="polite">
                  {filtered.length} booking{filtered.length === 1 ? "" : "s"} in this view · select
                  a row to see details
                </p>
                <Table
                  caption="Hospital appointments"
                  columns={columns}
                  rows={pageItems}
                  rowKey={(appointment) => appointment.id}
                  onRowClick={(appointment) => setSelectedId(appointment.id)}
                />
                <Pagination
                  className="mt-4"
                  page={safePage}
                  totalPages={totalPages}
                  total={filtered.length}
                  onPageChange={setPage}
                />
              </div>

              {selected && (
                <Card role="region" aria-label={`Details for appointment ${selected.reference}`}>
                  <CardHeader
                    title={`Appointment ${selected.reference}`}
                    description={`Created ${formatRelativeTime(selected.createdAt)} · last updated ${formatRelativeTime(selected.updatedAt)}`}
                    icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
                    actions={
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedId(null)}
                        iconRight={<ChevronRight className="h-4 w-4 rotate-180" aria-hidden="true" />}
                      >
                        Close
                      </Button>
                    }
                  />
                  <CardBody>
                    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                          Patient
                        </dt>
                        <dd className="mt-1 text-sm text-navy-800">
                          {selected.patientName ?? "Not disclosed"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                          Doctor
                        </dt>
                        <dd className="mt-1 text-sm text-navy-800">
                          {selected.doctorName ?? "Any available doctor"} · {selected.specialty}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                          Scheduled
                        </dt>
                        <dd className="mt-1 text-sm text-navy-800">
                          {formatDateTime(selected.start)} – {formatDateTime(selected.end)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                          Confirmation reference
                        </dt>
                        <dd className="mt-1 text-sm text-navy-800">
                          {selected.confirmationReference ?? "Not yet confirmed by the provider"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                          Booking channel
                        </dt>
                        <dd className="mt-1 text-sm text-navy-800">
                          {CHANNEL_LABELS[selected.bookingChannel]}
                        </dd>
                      </div>
                      {selected.cancellationReason && (
                        <div>
                          <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                            Cancellation reason
                          </dt>
                          <dd className="mt-1 text-sm text-navy-800">{selected.cancellationReason}</dd>
                        </div>
                      )}
                      {selected.notes && (
                        <div className="sm:col-span-2 lg:col-span-3">
                          <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                            Notes
                          </dt>
                          <dd className="mt-1 text-sm text-navy-800">{selected.notes}</dd>
                        </div>
                      )}
                    </dl>

                    <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-navy-100 pt-4">
                      {selected.status === "PENDING" && (
                        <>
                          <Button
                            size="sm"
                            loading={actionLoading}
                            onClick={() => void handleStatusChange("CONFIRMED")}
                            iconLeft={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                          >
                            Confirm appointment
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={actionLoading}
                            onClick={() => setCancelModalOpen(true)}
                            iconLeft={<XCircle className="h-4 w-4" aria-hidden="true" />}
                          >
                            Reject request
                          </Button>
                        </>
                      )}

                      {selected.status === "CONFIRMED" && (
                        <>
                          <Button
                            size="sm"
                            loading={actionLoading}
                            onClick={() => void handleStatusChange("COMPLETED")}
                            iconLeft={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                          >
                            Mark completed
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={actionLoading}
                            onClick={() => setCancelModalOpen(true)}
                            iconLeft={<XCircle className="h-4 w-4" aria-hidden="true" />}
                          >
                            Cancel appointment
                          </Button>
                        </>
                      )}

                      {selected.status === "WAITLISTED" && (
                        <Button
                          size="sm"
                          loading={actionLoading}
                          onClick={() => void handleStatusChange("CONFIRMED")}
                          iconLeft={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                        >
                          Confirm from waitlist
                        </Button>
                      )}

                      {(selected.status === "COMPLETED" || selected.status === "CANCELLED") && (
                        <p className="text-xs text-navy-500 italic">
                          This appointment is in a terminal status ({selected.status.toLowerCase()}). No further actions available.
                        </p>
                      )}
                    </div>
                  </CardBody>
                </Card>
              )}

              {cancelModalOpen && selected && (
                <Dialog
                  open
                  onClose={() => setCancelModalOpen(false)}
                  title={`Cancel Appointment ${selected.reference}`}
                  description="Provide a cancellation reason. The patient will be notified immediately."
                  footer={
                    <div className="flex justify-end gap-3">
                      <Button variant="outline" onClick={() => setCancelModalOpen(false)} disabled={actionLoading}>
                        Dismiss
                      </Button>
                      <Button
                        onClick={() => void handleStatusChange("CANCELLED", cancelReason.trim() || "Hospital administrative cancellation")}
                        loading={actionLoading}
                        className="bg-red-600 hover:bg-red-700 text-white"
                      >
                        Confirm cancellation
                      </Button>
                    </div>
                  }
                >
                  <div className="space-y-4">
                    <FormField label="Cancellation reason" htmlFor="cancel-reason" required>
                      <Textarea
                        id="cancel-reason"
                        rows={3}
                        placeholder="e.g. Doctor unavailable / clinic scheduling adjustment."
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                      />
                    </FormField>
                  </div>
                </Dialog>
              )}
            </div>
          )
        }
      </DataState>
    </div>
  );
}
