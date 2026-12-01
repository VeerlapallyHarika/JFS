import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Hospital as HospitalIcon,
  Info,
  MapPin,
  Stethoscope,
  Users,
} from "lucide-react";
import {
  Alert,
  Badge,
  BookingMethodBadge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ErrorState,
  FormField,
  Select,
  SkeletonList,
  Textarea,
  VerificationBadge,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DemoNotice } from "@/components/common/Notices";
import { useToast } from "@/context/ToastContext";
import { appointmentService, doctorService, hospitalService, waitlistService } from "@/services";
import type { Appointment, Doctor, DoctorSlot, Hospital } from "@/types";
import { cn } from "@/lib/cn";
import { formatLongDate, formatTime } from "@/lib/format";

type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const STEPS: Array<{ id: Step; label: string }> = [
  { id: 1, label: "Hospital" },
  { id: 2, label: "Doctor or specialty" },
  { id: 3, label: "Date and time" },
  { id: 4, label: "Consultation" },
  { id: 5, label: "Notes" },
  { id: 6, label: "Review" },
  { id: 7, label: "Confirmation" },
];

const TIME_BANDS = ["Morning", "Afternoon", "Evening"];

/**
 * Appointment booking flow.
 *
 * CONFIRMATION CONTRACT: the final status shown is whatever the backend (or an
 * authorised provider integration) returned. A pending request is never
 * displayed as confirmed, and duplicate submissions are blocked while a
 * request is in flight.
 */
export function BookAppointmentPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState<Step>(1);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [slots, setSlots] = useState<DoctorSlot[]>([]);
  const [loadingHospitals, setLoadingHospitals] = useState(true);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const [hospitalId, setHospitalId] = useState(searchParams.get("hospitalId") ?? "");
  const [doctorId, setDoctorId] = useState(searchParams.get("doctorId") ?? "");
  const [specialty, setSpecialty] = useState("");
  const [consultationType, setConsultationType] = useState<"IN_PERSON" | "VIDEO">("IN_PERSON");
  const [selectedSlotId, setSelectedSlotId] = useState(searchParams.get("slotId") ?? "");
  const [reason, setReason] = useState("");
  const [patientNotes, setPatientNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ appointment: Appointment; providerConfirmed: boolean; note: string } | null>(null);
  const [waitlistBands, setWaitlistBands] = useState<string[]>([]);

  const hospital = hospitals.find((h) => h.id === hospitalId) ?? null;
  const doctor = doctors.find((d) => d.id === doctorId) ?? null;
  const slot = slots.find((s) => s.id === selectedSlotId) ?? null;

  /* Hospitals */
  useEffect(() => {
    let cancelled = false;
    setLoadingHospitals(true);
    hospitalService
      .searchHospitals({ pageSize: 100 })
      .then((data) => {
        if (!cancelled) setHospitals(data.items);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoadingHospitals(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /* Doctors for the chosen hospital */
  useEffect(() => {
    if (!hospitalId) return;
    let cancelled = false;
    setLoadingDoctors(true);
    setDoctors([]);
    setSelectedSlotId("");

    doctorService
      .getDoctorsForHospital(hospitalId)
      .then((data) => {
        if (!cancelled) setDoctors(data);
      })
      .catch(() => {
        if (!cancelled) setDoctors([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingDoctors(false);
      });

    return () => {
      cancelled = true;
    };
  }, [hospitalId]);

  // Default specialty when a doctor is chosen.
  useEffect(() => {
    if (doctor) {
      setSpecialty(doctor.specialty);
      if (!doctor.consultationTypes.includes(consultationType)) {
        setConsultationType(doctor.consultationTypes[0] ?? "IN_PERSON");
      }
    }
  }, [doctor, consultationType]);

  /* Slots — only when a connected integration exists */
  const loadSlots = useCallback(() => {
    if (!doctorId) {
      setSlots([]);
      return;
    }
    let cancelled = false;
    setLoadingSlots(true);
    doctorService
      .getDoctorSlots(doctorId)
      .then((data) => {
        if (!cancelled) setSlots(data);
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
  }, [doctorId]);

  useEffect(() => loadSlots(), [loadSlots]);

  const availableSlots = useMemo(() => slots.filter((s) => s.available), [slots]);
  const slotsByDay = useMemo(() => {
    const map = new Map<string, DoctorSlot[]>();
    availableSlots.forEach((s) => {
      const day = s.start.slice(0, 10);
      const list = map.get(day) ?? [];
      list.push(s);
      map.set(day, list);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [availableSlots]);

  const hasIntegration =
    doctor?.providerIntegrationStatus === "CONNECTED" ||
    doctor?.providerIntegrationStatus === "DEMONSTRATION";

  const canSubmit = Boolean(hospitalId && (specialty || doctorId) && (selectedSlotId || !hasIntegration));

  async function submitBooking() {
    if (submitting) return; // guard against double submission
    setSubmitting(true);

    try {
      const created = await appointmentService.createAppointment({
        hospitalId,
        doctorId: doctorId || undefined,
        specialty: specialty || doctor?.specialty || "General Medicine",
        slotId: selectedSlotId || undefined,
        consultationType,
        reason: reason || undefined,
        patientNotes: patientNotes || undefined,
      });

      setResult(created);
      setStep(7);
      toast.success(
        created.providerConfirmed ? "Appointment confirmed" : "Booking request received",
        created.note,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "We could not create the booking.";
      toast.error("Booking failed", message);
      // Slot conflicts send the patient back to pick another time.
      if (error instanceof Error && /no longer available|slot/i.test(message)) {
        setSelectedSlotId("");
        setStep(3);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function joinWaitlist() {
    try {
      await waitlistService.enrollInWaitlist({
        hospitalId,
        doctorId: doctorId || undefined,
        specialty: specialty || doctor?.specialty || "General Medicine",
        preferredDateRange: {
          from: new Date().toISOString().slice(0, 10),
          to: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10),
        },
        preferredTimeBands: waitlistBands.length > 0 ? waitlistBands : ["Morning"],
      });
      toast.success("Added to the waitlist", "We will notify you if an opening appears.");
      navigate("/patient/appointments?tab=waitlist");
    } catch (error) {
      toast.error("Could not join the waitlist", error instanceof Error ? error.message : "Please try again.");
    }
  }

  if (error && hospitals.length === 0 && !loadingHospitals) {
    return (
      <div>
        <ErrorState
          title="We could not load hospitals"
          description={error instanceof Error ? error.message : "Something went wrong."}
          onRetry={() => navigate(0)}
        />
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Book an appointment"
        description="A booking is only confirmed once the hospital or provider confirms it."
      />

      <div className="mb-4">
        <DemoNotice>
          No real provider is connected in this build. Bookings created here are demonstration
          records and no real appointment will be made.
        </DemoNotice>
      </div>

      {/* Stepper */}
      {step < 7 && (
        <ol aria-label="Booking progress" className="mb-6 flex gap-2">
          {STEPS.map((item) => {
            const done = item.id < step;
            const active = item.id === step;
            return (
              <li key={item.id} className="flex flex-1 flex-col gap-1.5">
                <div
                  className={cn(
                    "h-1.5 rounded-full",
                    done ? "bg-brand-500" : active ? "gradient-brand" : "bg-navy-100",
                  )}
                />
                <span
                  className={cn(
                    "truncate text-xs font-medium",
                    active ? "text-navy-900" : done ? "text-navy-600" : "text-navy-400",
                  )}
                >
                  {item.label}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {/* -------------------------------------------------------------- */}
      {/* Step 1 — Hospital                                              */}
      {/* -------------------------------------------------------------- */}
      {step === 1 && (
        <Card>
          <CardHeader title="Select a hospital" description="Choose where you would like to be seen." />
          <CardBody>
            {loadingHospitals ? (
              <SkeletonList count={3} />
            ) : hospitals.length === 0 ? (
              <EmptyState
                icon={<HospitalIcon className="h-6 w-6" aria-hidden="true" />}
                title="No hospitals available"
                description="The directory returned no records. Try again shortly."
              />
            ) : (
              <>
                <ul className="space-y-3">
                  {hospitals.map((entry) => {
                    const selected = entry.id === hospitalId;
                    return (
                      <li key={entry.id}>
                        <label
                          className={cn(
                            "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors",
                            selected ? "border-brand-400 bg-brand-50" : "border-navy-200 bg-white hover:border-navy-300",
                          )}
                        >
                          <input
                            type="radio"
                            name="hospital"
                            checked={selected}
                            onChange={() => setHospitalId(entry.id)}
                            className="mt-1 h-4 w-4 shrink-0 cursor-pointer border-navy-300 text-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-navy-900">{entry.name}</span>
                              <VerificationBadge status={entry.verificationStatus} />
                            </span>
                            <span className="mt-1 block text-xs text-navy-500">
                              {entry.locality}, {entry.city}
                            </span>
                            <span className="mt-2 flex flex-wrap items-center gap-2">
                              <BookingMethodBadge method={entry.bookingMethod} />
                              <span className="text-xs text-navy-500">
                                {entry.specialties.slice(0, 3).join(" · ")}
                              </span>
                            </span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-6 flex justify-end">
                  <Button
                    disabled={!hospitalId}
                    onClick={() => setStep(2)}
                    iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  >
                    Continue
                  </Button>
                </div>
              </>
            )}
          </CardBody>
        </Card>
      )}

      {/* -------------------------------------------------------------- */}
      {/* Step 2 — Doctor or specialty                                   */}
      {/* -------------------------------------------------------------- */}
      {step === 2 && (
        <Card>
          <CardHeader
            title="Select a doctor or specialty"
            description={`Booking at ${hospital?.name ?? "the selected hospital"}.`}
          />
          <CardBody className="space-y-6">
            {loadingDoctors ? (
              <SkeletonList count={2} />
            ) : doctors.length === 0 ? (
              <Alert tone="info" title="No doctors listed for this hospital">
                <p className="leading-relaxed">
                  You can still book by specialty, and the hospital will allocate an appropriate
                  clinician.
                </p>
              </Alert>
            ) : (
              <ul className="space-y-3">
                {doctors.map((entry) => {
                  const selected = entry.id === doctorId;
                  return (
                    <li key={entry.id}>
                      <label
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors",
                          selected ? "border-brand-400 bg-brand-50" : "border-navy-200 bg-white hover:border-navy-300",
                        )}
                      >
                        <input
                          type="radio"
                          name="doctor"
                          checked={selected}
                          onChange={() => setDoctorId(entry.id)}
                          className="mt-1 h-4 w-4 shrink-0 cursor-pointer border-navy-300 text-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-navy-900">{entry.name}</span>
                          <span className="mt-0.5 block text-xs text-navy-600">{entry.specialty}</span>
                          <span className="mt-1 block text-xs text-navy-500">
                            {entry.qualificationVerified
                              ? entry.qualifications
                              : "Qualifications not yet verified"}
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}

            <FormField
              label="Specialty"
              htmlFor="booking-specialty"
              hint="Used when no specific doctor is selected."
            >
              <Select
                id="booking-specialty"
                value={specialty}
                onChange={(event) => {
                  setSpecialty(event.target.value);
                  setDoctorId("");
                }}
                placeholder="Choose a specialty"
              >
                {Array.from(
                  new Set([
                    ...(hospital?.specialties ?? []),
                    ...doctors.map((d) => d.specialty),
                  ]),
                ).map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            </FormField>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
              <Button variant="outline" onClick={() => setStep(1)} iconLeft={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}>
                Back
              </Button>
              <Button disabled={!specialty && !doctorId} onClick={() => setStep(3)} iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                Continue
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* -------------------------------------------------------------- */}
      {/* Step 3 — Date and time                                         */}
      {/* -------------------------------------------------------------- */}
      {step === 3 && (
        <Card>
          <CardHeader
            title="Select a date and time"
            description="Times are shown only when a provider integration reports them."
          />
          <CardBody className="space-y-6">
            {!doctor && (
              <Alert tone="info" title="No specific doctor selected">
                <p className="leading-relaxed">
                  Without a specific doctor there is no live schedule to query. Continue to review
                  and the hospital will propose a time, or join the waitlist for the specialty.
                </p>
              </Alert>
            )}

            {doctor && !hasIntegration && (
              <div className="space-y-4">
                <Alert tone="warning" title="No live availability for this doctor">
                  <p className="leading-relaxed">
                    {doctor.name} has no connected provider integration, so appointment times
                    cannot be shown. You can join the waitlist and be notified if an opening
                    appears, or contact the hospital directly.
                  </p>
                </Alert>

                <div className="rounded-xl border border-navy-200 bg-surface-subtle p-4">
                  <p className="text-sm font-semibold text-navy-900">Join the waitlist instead</p>
                  <p className="mt-1 text-sm text-navy-600">
                    We will check for openings in your preferred time bands and notify you.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {TIME_BANDS.map((band) => {
                      const selected = waitlistBands.includes(band);
                      return (
                        <button
                          key={band}
                          type="button"
                          aria-pressed={selected}
                          onClick={() =>
                            setWaitlistBands((current) =>
                              current.includes(band)
                                ? current.filter((b) => b !== band)
                                : [...current, band],
                            )
                          }
                          className={cn(
                            "rounded-full border px-3 py-1 text-sm font-medium transition-colors",
                            selected
                              ? "border-brand-400 bg-brand-50 text-brand-800"
                              : "border-navy-200 bg-white text-navy-700 hover:border-navy-300",
                          )}
                        >
                          {band}
                        </button>
                      );
                    })}
                  </div>
                  <Button
                    className="mt-4"
                    variant="outline"
                    onClick={() => void joinWaitlist()}
                    iconLeft={<Users className="h-4 w-4" aria-hidden="true" />}
                  >
                    Join waitlist
                  </Button>
                </div>
              </div>
            )}

            {doctor && hasIntegration && loadingSlots && <SkeletonList count={3} />}

            {doctor && hasIntegration && !loadingSlots && slotsByDay.length === 0 && (
              <Alert tone="warning" title="No open slots in the next 10 days">
                <p className="leading-relaxed">
                  The provider currently reports no available times. Join the waitlist and you will
                  be notified if something opens up.
                </p>
              </Alert>
            )}

            {doctor && hasIntegration && !loadingSlots && slotsByDay.length > 0 && (
              <>
                {doctor.providerIntegrationStatus === "DEMONSTRATION" && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    These times come from a demonstration integration and are not real
                    availability.
                  </p>
                )}

                <div className="space-y-5">
                  {slotsByDay.map(([day, daySlots]) => (
                    <div key={day}>
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                        <Calendar className="h-4 w-4 text-brand-600" aria-hidden="true" />
                        {formatLongDate(day)}
                      </h3>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {daySlots.map((entry) => {
                          const selected = entry.id === selectedSlotId;
                          return (
                            <button
                              key={entry.id}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => setSelectedSlotId(entry.id)}
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                                selected
                                  ? "border-brand-500 bg-brand-50 text-brand-900"
                                  : "border-navy-200 bg-white text-navy-800 hover:border-brand-300",
                              )}
                            >
                              <Clock className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                              {formatTime(entry.start)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
              <Button variant="outline" onClick={() => setStep(2)} iconLeft={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}>
                Back
              </Button>
              <Button disabled={!canSubmit} onClick={() => setStep(4)} iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                Continue
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* -------------------------------------------------------------- */}
      {/* Step 4 — Consultation details                                  */}
      {/* -------------------------------------------------------------- */}
      {step === 4 && (
        <Card>
          <CardHeader
            title="Consultation details"
            description="Tell the clinic how you would like to be seen and why."
          />
          <CardBody className="space-y-5">
            <FormField label="Consultation type" htmlFor="consultation-type">
              <Select
                id="consultation-type"
                value={consultationType}
                onChange={(event) => setConsultationType(event.target.value as "IN_PERSON" | "VIDEO")}
              >
                <option value="IN_PERSON">In person</option>
                <option value="VIDEO">Video consultation</option>
              </Select>
            </FormField>

            <FormField
              label="Reason for the visit"
              htmlFor="reason"
              hint="Optional. A short summary helps the clinic prepare."
            >
              <Textarea
                id="reason"
                rows={3}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="For example: persistent cough for two weeks"
              />
            </FormField>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
              <Button variant="outline" onClick={() => setStep(3)} iconLeft={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}>
                Back
              </Button>
              <Button onClick={() => setStep(5)} iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                Continue
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* -------------------------------------------------------------- */}
      {/* Step 5 — Notes                                                 */}
      {/* -------------------------------------------------------------- */}
      {step === 5 && (
        <Card>
          <CardHeader
            title="Anything else the hospital should know?"
            description="Optional. These notes go to the hospital front desk with your request."
          />
          <CardBody className="space-y-5">
            <FormField label="Notes for the hospital" htmlFor="patient-notes" hint="Optional.">
              <Textarea
                id="patient-notes"
                rows={3}
                value={patientNotes}
                onChange={(event) => setPatientNotes(event.target.value)}
                placeholder="For example: I use a wheelchair, or I need an interpreter."
              />
            </FormField>

            <Alert tone="info" title="Keep clinical details private">
              <p className="leading-relaxed">
                Do not include sensitive clinical information here. You can share a medical report
                from your records with the provider after the hospital confirms your appointment.
              </p>
            </Alert>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
              <Button variant="outline" onClick={() => setStep(4)} iconLeft={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}>
                Back
              </Button>
              <Button onClick={() => setStep(6)} iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                Review booking
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* -------------------------------------------------------------- */}
      {/* Step 6 — Review                                                */}
      {/* -------------------------------------------------------------- */}
      {step === 6 && (
        <Card>
          <CardHeader title="Review your booking" description="Check the details before submitting." />
          <CardBody className="space-y-6">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">Hospital</dt>
                <dd className="mt-1 text-sm font-medium text-navy-900">{hospital?.name}</dd>
                <dd className="text-xs text-navy-500">
                  {hospital?.locality}, {hospital?.city}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">Clinician</dt>
                <dd className="mt-1 text-sm font-medium text-navy-900">
                  {doctor?.name ?? `Any available ${specialty} clinician`}
                </dd>
                <dd className="text-xs text-navy-500">{specialty}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">Consultation</dt>
                <dd className="mt-1 text-sm text-navy-800">
                  {consultationType === "IN_PERSON" ? "In person" : "Video consultation"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">Time</dt>
                <dd className="mt-1 text-sm text-navy-800">
                  {slot ? `${formatLongDate(slot.start)}, ${formatTime(slot.start)}` : "To be arranged by the hospital"}
                </dd>
              </div>
            </dl>

            {reason && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Reason</p>
                <p className="mt-1 text-sm text-navy-800">{reason}</p>
              </div>
            )}

            {patientNotes && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Notes</p>
                <p className="mt-1 text-sm text-navy-800">{patientNotes}</p>
              </div>
            )}

            {slot?.source === "DEMONSTRATION" && (
              <Alert tone="warning" title="Demonstration slot">
                This time comes from a demonstration integration and does not represent real
                availability.
              </Alert>
            )}

            <Alert tone="info" title="What happens after you submit">
              <p className="leading-relaxed">
                Your booking request is sent to the hospital. It will appear as{" "}
                <strong>Pending</strong> until the hospital confirms it — we will not show it as
                confirmed before that, and you should not travel until you receive a confirmation.
              </p>
            </Alert>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
              <Button variant="outline" onClick={() => setStep(5)} iconLeft={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}>
                Back
              </Button>
              <Button
                onClick={() => void submitBooking()}
                loading={submitting}
                loadingText="Submitting…"
                iconLeft={<CalendarPlus className="h-4 w-4" aria-hidden="true" />}
              >
                Confirm booking request
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* -------------------------------------------------------------- */}
      {/* Step 7 — Result                                                */}
      {/* -------------------------------------------------------------- */}
      {step === 7 && result && (
        <Card>
          <CardBody className="space-y-5">
            <div
              role="status"
              className={cn(
                "flex items-start gap-3 rounded-xl border p-4",
                result.providerConfirmed
                  ? "border-brand-300 bg-brand-50 text-brand-900"
                  : "border-amber-300 bg-amber-50 text-amber-900",
              )}
            >
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-base font-bold">
                  {result.providerConfirmed ? "Appointment confirmed" : "Booking request received"}
                </p>
                <p className="mt-1 text-sm leading-relaxed">{result.note}</p>
              </div>
            </div>

            <div className="rounded-xl border border-navy-200 bg-surface-subtle p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                Booking reference
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-navy-900">
                {result.appointment.reference}
              </p>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-navy-500">Status</dt>
                  <dd className="font-medium capitalize text-navy-900">
                    {result.appointment.status.toLowerCase()}
                  </dd>
                </div>
                <div>
                  <dt className="text-navy-500">Hospital</dt>
                  <dd className="font-medium text-navy-900">{result.appointment.hospitalName}</dd>
                </div>
                <div>
                  <dt className="text-navy-500">When</dt>
                  <dd className="font-medium text-navy-900">
                    {formatLongDate(result.appointment.start)}, {formatTime(result.appointment.start)}
                  </dd>
                </div>
                <div>
                  <dt className="text-navy-500">Channel</dt>
                  <dd>
                    <Badge tone={result.appointment.bookingChannel === "LIVE_INTEGRATION" ? "brand" : "amber"}>
                      {result.appointment.bookingChannel === "LIVE_INTEGRATION"
                        ? "Live provider booking"
                        : "Demonstration booking"}
                    </Badge>
                  </dd>
                </div>
              </dl>
            </div>

            <Alert tone="info" title="Notifications">
              <p className="leading-relaxed">
                Updates will appear in your notification centre. Email and SMS delivery statuses
                are only shown as delivered when the backend confirms them.
              </p>
            </Alert>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link to={`/patient/appointments/${result.appointment.id}`}>
                <Button fullWidth iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                  View appointment
                </Button>
              </Link>
              <Link to="/patient/appointments">
                <Button variant="outline" fullWidth>
                  All my appointments
                </Button>
              </Link>
            </div>
          </CardBody>
        </Card>
      )}

      {step === 1 && !loadingHospitals && hospitals.length > 0 && (
        <p className="mt-6 flex items-start gap-2 text-sm text-navy-500">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Listing a hospital here does not imply live availability. Availability appears only when
          a connected provider reports it.
        </p>
      )}

      {step > 1 && step < 5 && (
        <p className="mt-6 flex items-start gap-2 text-sm text-navy-500">
          <Stethoscope className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Need help choosing?{" "}
          <Link to="/doctors" className="font-semibold text-brand-700 hover:underline">
            Browse doctors
          </Link>
        </p>
      )}

      {step === 1 && hospital && (
        <p className="mt-4 flex items-start gap-2 text-sm text-navy-500">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {hospital.addressLine}, {hospital.locality}
        </p>
      )}
    </div>
  );
}
