import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, CheckCircle2, Clock, XCircle } from "lucide-react";
import {
  Alert,
  AppointmentStatusBadge,
  Badge,
  Button,
  DemoBadge,
  Dialog,
  EmptyState,
  FormField,
  Input,
  Select,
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
import { formatDateTime, formatTime, toDateInputValue } from "@/lib/format";

interface StatusTab {
  id: string;
  label: string;
  status?: AppointmentStatus;
}

const TABS: StatusTab[] = [
  { id: "ALL", label: "All" },
  { id: "CONFIRMED", label: "Confirmed", status: "CONFIRMED" },
  { id: "PENDING", label: "Pending", status: "PENDING" },
  { id: "COMPLETED", label: "Completed", status: "COMPLETED" },
  { id: "CANCELLED", label: "Cancelled", status: "CANCELLED" },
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

/** ISO timestamp for local midnight of a yyyy-mm-dd input value. */
function dayStartIso(dateInput: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateInput);
  const now = new Date();
  const year = match ? Number(match[1]) : now.getFullYear();
  const month = match ? Number(match[2]) : now.getMonth() + 1;
  const day = match ? Number(match[3]) : now.getDate();
  const date = new Date(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

export function DoctorAppointmentsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const doctorId = user?.doctorId;

  const [dateInput, setDateInput] = useState(() => toDateInputValue(new Date()));
  const [appointments, setAppointments] = useState<Appointment[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [activeTab, setActiveTab] = useState("ALL");

  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [statusDraft, setStatusDraft] = useState<AppointmentStatus>("CONFIRMED");
  const [notesDraft, setNotesDraft] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    if (!doctorId) {
      setAppointments(null);
      setError(new Error("This account is not linked to a provider profile."));
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }

    appointmentService
      .getDoctorAppointments(dayStartIso(dateInput))
      .then((data) => {
        if (!cancelled) setAppointments(data);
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
  }, [doctorId, dateInput]);

  useEffect(() => load(), [load]);

  function openStatusModal(appointment: Appointment) {
    setSelectedAppointment(appointment);
    setStatusDraft(appointment.status);
    setNotesDraft(appointment.notes || "");
  }

  async function handleSaveStatus() {
    if (!selectedAppointment) return;
    setSavingStatus(true);
    try {
      const updated = await appointmentService.updateAppointmentStatus(
        selectedAppointment.id,
        statusDraft,
        notesDraft.trim() || undefined,
      );
      setAppointments((prev) =>
        prev ? prev.map((a) => (a.id === updated.id ? updated : a)) : prev,
      );
      toast.success("Appointment updated", `Status successfully set to ${statusDraft.toLowerCase()}.`);
      setSelectedAppointment(null);
    } catch (err) {
      toast.error(
        "Could not update status",
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setSavingStatus(false);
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

  const columns: Array<Column<Appointment>> = [
    {
      key: "time",
      header: "Time",
      cell: (appointment) => (
        <div className="flex flex-col">
          <span className="font-semibold text-navy-900">{formatTime(appointment.start)}</span>
          <span className="text-xs text-navy-500">to {formatTime(appointment.end)}</span>
        </div>
      ),
    },
    {
      key: "patient",
      header: "Patient",
      cell: (appointment) => (
        <div className="flex flex-col gap-1">
          <span className="font-medium text-navy-900">
            {appointment.patientName ?? "Not disclosed"}
          </span>
          {appointment.demoData && <DemoBadge />}
        </div>
      ),
    },
    {
      key: "specialty",
      header: "Specialty",
      cell: (appointment) => appointment.specialty,
    },
    {
      key: "consultationType",
      header: "Consultation type",
      cell: (appointment) => (
        <Badge tone={appointment.consultationType === "VIDEO" ? "azure" : "brand"}>
          {CONSULTATION_LABELS[appointment.consultationType]}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (appointment) => <AppointmentStatusBadge status={appointment.status} />,
    },
    {
      key: "channel",
      header: "Booking channel",
      cell: (appointment) => (
        <Badge tone={appointment.bookingChannel === "DEMONSTRATION" ? "amber" : "neutral"}>
          {CHANNEL_LABELS[appointment.bookingChannel]}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      cell: (appointment) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => openStatusModal(appointment)}
        >
          Update status
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Appointments"
        description="Your bookings for a chosen date, with the status exactly as the appointment service returned it."
      />

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <FormField
          label="Appointment date"
          htmlFor="doctor-appointment-date"
          required
          className="sm:max-w-[16rem]"
        >
          <Input
            id="doctor-appointment-date"
            type="date"
            value={dateInput}
            onChange={(event) => setDateInput(event.target.value)}
            iconLeft={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
          />
        </FormField>
        <p className="text-sm text-navy-500" role="status" aria-live="polite">
          {loading
            ? "Loading appointments…"
            : `${filtered.length} of ${appointments?.length ?? 0} appointment${
                (appointments?.length ?? 0) === 1 ? "" : "s"
              } shown`}
        </p>
      </div>

      <Tabs
        label="Filter appointments by status"
        items={tabItems}
        active={activeTab}
        onChange={setActiveTab}
        className="mb-6"
      />

      <Alert tone="info" title="Manage your schedule and consultations" className="mb-6">
        Update booking statuses directly as consultations take place. Changing a status here sends an
        immediate notification to the patient and keeps hospital records synchronized.
      </Alert>

      <DataState
        loading={loading}
        error={error}
        data={appointments}
        onRetry={load}
        emptyTitle="No appointments on this date"
        emptyDescription="Nothing was returned for the selected day. Choose another date to see other bookings."
        loadingFallback={<SkeletonList count={5} />}
      >
        {() =>
          filtered.length === 0 ? (
            <EmptyState
              title={
                activeTab === "ALL"
                  ? "No appointments on this date"
                  : `No ${TABS.find((t) => t.id === activeTab)?.label.toLowerCase()} appointments`
              }
              description="No bookings match this status on the selected date. Switch tabs or pick another date."
            />
          ) : (
            <Table
              caption={`Appointments on ${dateInput}`}
              columns={columns}
              rows={filtered}
              rowKey={(appointment) => appointment.id}
            />
          )
        }
      </DataState>

      {selectedAppointment && (
        <Dialog
          open
          onClose={() => setSelectedAppointment(null)}
          title={`Update Appointment ${selectedAppointment.reference}`}
          description={`Patient: ${selectedAppointment.patientName ?? "Not disclosed"} · ${formatDateTime(selectedAppointment.start)}`}
          footer={
            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setSelectedAppointment(null)}
                disabled={savingStatus}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveStatus}
                loading={savingStatus}
                loadingText="Saving…"
              >
                Save status
              </Button>
            </div>
          }
        >
          <div className="space-y-4">
            <FormField label="Consultation status" htmlFor="status-select" required>
              <Select
                id="status-select"
                value={statusDraft}
                onChange={(e) => setStatusDraft(e.target.value as AppointmentStatus)}
              >
                <option value="CONFIRMED">Confirmed</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="PENDING">Pending</option>
              </Select>
            </FormField>

            <FormField
              label="Consultation notes / reason"
              htmlFor="notes-input"
              hint="Optional clinical or administrative notes. If cancelling, provide a reason."
            >
              <Textarea
                id="notes-input"
                rows={3}
                placeholder="e.g. Consultation completed, advised 5-day follow up."
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
              />
            </FormField>
          </div>
        </Dialog>
      )}
    </div>
  );
}
