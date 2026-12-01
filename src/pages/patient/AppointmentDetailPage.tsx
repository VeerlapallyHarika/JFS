import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CalendarPlus,
  Clock,
  MapPin,
  Stethoscope,
  XCircle,
} from "lucide-react";
import {
  Alert,
  AppointmentStatusBadge,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Dialog,
  ErrorState,
  FormField,
  SkeletonList,
  Textarea,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DemoNotice } from "@/components/common/Notices";
import { useToast } from "@/context/ToastContext";
import { appointmentService, doctorService } from "@/services";
import type { Appointment, DoctorSlot } from "@/types";
import { cn } from "@/lib/cn";
import { formatDateTime, formatLongDate, formatTime } from "@/lib/format";

/**
 * Appointment detail.
 *
 * Cancellation and rescheduling only change the displayed status once the
 * service returns the updated record — the UI never optimistically marks an
 * appointment cancelled or confirmed.
 */
export function AppointmentDetailPage() {
  const { appointmentId = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [slots, setSlots] = useState<DoctorSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [newSlotId, setNewSlotId] = useState("");
  const [rescheduling, setRescheduling] = useState(false);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    appointmentService
      .getAppointment(appointmentId)
      .then((data) => {
        if (!cancelled) setAppointment(data);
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
  }, [appointmentId]);

  useEffect(() => load(), [load]);

  const canModify = useMemo(
    () =>
      appointment !== null &&
      (appointment.status === "CONFIRMED" || appointment.status === "PENDING"),
    [appointment],
  );

  const loadSlots = useCallback(() => {
    if (!appointment?.doctorId) {
      setSlots([]);
      return;
    }
    let cancelled = false;
    setLoadingSlots(true);
    doctorService
      .getDoctorSlots(appointment.doctorId)
      .then((data) => {
        if (!cancelled) setSlots(data.filter((s) => s.available && s.id !== appointment.slotId));
      })
      .catch(() => {
        if (!cancelled) setSlots([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });
    return () => {
      cancelled = true;
    };
  }, [appointment?.doctorId, appointment?.slotId]);

  useEffect(() => loadSlots(), [loadSlots]);

  async function onCancel() {
    if (cancelling) return;
    setCancelling(true);
    try {
      const updated = await appointmentService.cancelAppointment(appointmentId, cancelReason.trim());
      setAppointment(updated);
      setCancelOpen(false);
      toast.success("Appointment cancelled", "The hospital has been notified of the cancellation.");
    } catch (err) {
      toast.error("Could not cancel", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setCancelling(false);
    }
  }

  async function onReschedule() {
    if (rescheduling || !newSlotId) return;
    setRescheduling(true);
    try {
      const updated = await appointmentService.rescheduleAppointment(appointmentId, newSlotId);
      setAppointment(updated);
      setRescheduleOpen(false);
      setNewSlotId("");
      toast.success(
        "Reschedule requested",
        "The new time is pending hospital confirmation until they accept it.",
      );
    } catch (err) {
      toast.error("Could not reschedule", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setRescheduling(false);
    }
  }

  const slotsByDay = useMemo(() => {
    const map = new Map<string, DoctorSlot[]>();
    slots.forEach((s) => {
      const day = s.start.slice(0, 10);
      const list = map.get(day) ?? [];
      list.push(s);
      map.set(day, list);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [slots]);

  if (loading) {
    return (
      <div className="max-w-3xl">
        <SkeletonList count={4} />
      </div>
    );
  }

  if (error || !appointment) {
    return (
      <div className="max-w-3xl">
        <ErrorState
          title="We could not load this appointment"
          description={error instanceof Error ? error.message : "The appointment could not be found."}
          onRetry={load}
        />
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <Link
        to="/patient/appointments"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to my appointments
      </Link>

      <PageHeader
        title={appointment.doctorName ?? appointment.specialty}
        description={`Booking reference ${appointment.reference}`}
        actions={
          canModify ? (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => setRescheduleOpen(true)}
                iconLeft={<CalendarClock className="h-4 w-4" aria-hidden="true" />}
              >
                Reschedule
              </Button>
              <Button
                variant="danger"
                onClick={() => setCancelOpen(true)}
                iconLeft={<XCircle className="h-4 w-4" aria-hidden="true" />}
              >
                Cancel
              </Button>
            </div>
          ) : undefined
        }
      />

      {appointment.demoData && (
        <div className="mb-5">
          <DemoNotice>This is a demonstration booking. No real appointment exists.</DemoNotice>
        </div>
      )}

      {appointment.status === "PENDING" && (
        <Alert tone="warning" title="Awaiting hospital confirmation" className="mb-5">
          <p className="leading-relaxed">
            Your request has been received but not yet confirmed by the hospital. Please do not
            travel until you receive a confirmation notification.
          </p>
        </Alert>
      )}

      {appointment.status === "CANCELLED" && (
        <Alert tone="danger" title="This appointment was cancelled" className="mb-5">
          <p className="leading-relaxed">
            {appointment.cancellationReason ?? "No reason was recorded."}
          </p>
        </Alert>
      )}

      {appointment.status === "WAITLISTED" && (
        <Alert tone="info" title="You are on the waitlist" className="mb-5">
          <p className="leading-relaxed">
            We will notify you if an opening appears for this appointment type.
          </p>
        </Alert>
      )}

      <div className="space-y-6">
        <Card>
          <CardHeader title="Appointment details" />
          <CardBody className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <AppointmentStatusBadge status={appointment.status} />
              <Badge tone={appointment.bookingChannel === "LIVE_INTEGRATION" ? "brand" : "amber"}>
                {appointment.bookingChannel === "LIVE_INTEGRATION"
                  ? "Live provider booking"
                  : appointment.bookingChannel === "EXTERNAL_REFERRAL"
                    ? "External referral"
                    : "Demonstration booking"}
              </Badge>
              <Badge tone="neutral">
                {appointment.consultationType === "IN_PERSON" ? "In person" : "Video consultation"}
              </Badge>
            </div>

            <dl className="grid gap-5 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-navy-400" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">When</dt>
                  <dd className="mt-1 text-sm font-medium text-navy-900">
                    {formatLongDate(appointment.start)}
                  </dd>
                  <dd className="text-sm text-navy-600">
                    {formatTime(appointment.start)} – {formatTime(appointment.end)}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-navy-400" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">Hospital</dt>
                  <dd className="mt-1 text-sm font-medium text-navy-900">
                    <Link to={`/hospitals/${appointment.hospitalId}`} className="hover:text-brand-700">
                      {appointment.hospitalName}
                    </Link>
                  </dd>
                  <dd className="flex items-center gap-1 text-sm text-navy-600">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {appointment.locality}, Hyderabad
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Stethoscope className="mt-0.5 h-5 w-5 shrink-0 text-navy-400" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                    Clinician
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-navy-900">
                    {appointment.doctorId ? (
                      <Link to={`/doctors/${appointment.doctorId}`} className="hover:text-brand-700">
                        {appointment.doctorName}
                      </Link>
                    ) : (
                      `Any available ${appointment.specialty} clinician`
                    )}
                  </dd>
                  <dd className="text-sm text-navy-600">{appointment.specialty}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-navy-400" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                    Confirmation
                  </dt>
                  <dd className="mt-1 text-sm text-navy-900">
                    {appointment.confirmationReference ?? (
                      <span className="text-navy-500">Not yet confirmed by the provider</span>
                    )}
                  </dd>
                  <dd className="text-xs text-navy-500">
                    Created {formatDateTime(appointment.createdAt)}
                  </dd>
                </div>
              </div>
            </dl>

            {appointment.notes && (
              <div className="rounded-xl border border-navy-100 bg-surface-subtle p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Your notes</p>
                <p className="mt-1 text-sm leading-relaxed text-navy-800">{appointment.notes}</p>
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Booking history" />
          <CardBody>
            <ol className="space-y-3">
              <li className="flex items-start gap-3 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
                <div>
                  <p className="font-medium text-navy-900">Booking created</p>
                  <p className="text-xs text-navy-500">{formatDateTime(appointment.createdAt)}</p>
                </div>
              </li>
              {appointment.confirmationReference && (
                <li className="flex items-start gap-3 text-sm">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-navy-900">Confirmed by the provider</p>
                    <p className="text-xs text-navy-500">{formatDateTime(appointment.updatedAt)}</p>
                  </div>
                </li>
              )}
              {appointment.status === "CANCELLED" && (
                <li className="flex items-start gap-3 text-sm">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-navy-900">Cancelled</p>
                    <p className="text-xs text-navy-500">{formatDateTime(appointment.updatedAt)}</p>
                  </div>
                </li>
              )}
            </ol>
          </CardBody>
        </Card>

        {!canModify && (
          <Link to="/patient/appointments/book">
            <Button variant="outline" fullWidth iconLeft={<CalendarPlus className="h-4 w-4" aria-hidden="true" />}>
              Book a new appointment
            </Button>
          </Link>
        )}
      </div>

      {/* Cancel dialog */}
      <Dialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel this appointment?"
        description="The hospital will be notified. You can rebook later if you need to."
        busy={cancelling}
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              Keep appointment
            </Button>
            <Button variant="danger" loading={cancelling} onClick={() => void onCancel()}>
              Cancel appointment
            </Button>
          </>
        }
      >
        <FormField
          label="Reason for cancelling"
          htmlFor="cancel-reason"
          hint="Optional, but it helps the hospital plan."
        >
          <Textarea
            id="cancel-reason"
            rows={3}
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            placeholder="For example: I found an earlier slot elsewhere."
          />
        </FormField>
      </Dialog>

      {/* Reschedule dialog */}
      <Dialog
        open={rescheduleOpen}
        onClose={() => setRescheduleOpen(false)}
        title="Reschedule this appointment"
        description="Choose a new time. The appointment returns to pending until the hospital confirms the change."
        size="lg"
        busy={rescheduling}
        footer={
          <>
            <Button variant="outline" onClick={() => setRescheduleOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!newSlotId}
              loading={rescheduling}
              onClick={() => void onReschedule()}
            >
              Request new time
            </Button>
          </>
        }
      >
        {!appointment.doctorId ? (
          <Alert tone="info" title="Rescheduling needs a specific clinician">
            <p className="leading-relaxed">
              This booking is not linked to a named doctor, so there is no schedule to offer new
              times from. Please cancel and rebook, or contact the hospital directly.
            </p>
          </Alert>
        ) : loadingSlots ? (
          <SkeletonList count={2} />
        ) : slotsByDay.length === 0 ? (
          <Alert tone="warning" title="No alternative times available">
            <p className="leading-relaxed">
              The provider currently reports no other open slots. You can cancel and join the
              waitlist instead.
            </p>
          </Alert>
        ) : (
          <div className="space-y-4">
            <fieldset>
              <legend className="mb-3 text-sm font-semibold text-navy-900">
                Choose a new time
              </legend>
              <div className="space-y-5">
                {slotsByDay.map(([day, daySlots]) => (
                  <div key={day}>
                    <h4 className="text-sm font-medium text-navy-700">{formatLongDate(day)}</h4>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {daySlots.map((entry) => {
                        const selected = entry.id === newSlotId;
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setNewSlotId(entry.id)}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors",
                              selected
                                ? "border-brand-500 bg-brand-50 text-brand-900"
                                : "border-navy-200 bg-white text-navy-800 hover:border-brand-300",
                            )}
                          >
                            {formatTime(entry.start)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>
            <p className="text-xs text-navy-500">
              Selecting a new time here does not confirm it. The hospital must accept the change
              before it is final.
            </p>
          </div>
        )}
      </Dialog>
    </div>
  );
}
