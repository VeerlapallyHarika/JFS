import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CalendarPlus,
  Clock,
  ExternalLink,
  GraduationCap,
  Languages,
  MapPin,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorState,
  IntegrationBadge,
  SkeletonList,
  VerificationBadge,
} from "@/components/ui";
import { DemoNotice } from "@/components/common/Notices";
import { doctorService } from "@/services";
import type { Doctor, DoctorSlot } from "@/types";
import { formatDate, formatLongDate, formatTime } from "@/lib/format";

/** Groups slots by calendar day for readable display. */
function groupByDay(slots: DoctorSlot[]): Array<{ day: string; slots: DoctorSlot[] }> {
  const map = new Map<string, DoctorSlot[]>();
  slots.forEach((slot) => {
    const day = slot.start.slice(0, 10);
    const list = map.get(day) ?? [];
    list.push(slot);
    map.set(day, list);
  });
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, daySlots]) => ({ day, slots: daySlots }));
}

export function DoctorProfilePage() {
  const { doctorId = "" } = useParams();
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [slots, setSlots] = useState<DoctorSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    doctorService
      .getDoctor(doctorId)
      .then((data) => {
        if (!cancelled) setDoctor(data);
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
  }, [doctorId]);

  // Slots are only fetched when a provider integration actually exists.
  useEffect(() => {
    let cancelled = false;
    if (!doctor) return;

    const hasIntegration =
      doctor.providerIntegrationStatus === "CONNECTED" ||
      doctor.providerIntegrationStatus === "DEMONSTRATION";

    if (!hasIntegration) {
      setSlotsLoading(false);
      return;
    }

    setSlotsLoading(true);
    doctorService
      .getDoctorSlots(doctor.id)
      .then((data) => {
        if (!cancelled) setSlots(data.filter((slot) => slot.available));
      })
      .catch(() => {
        if (!cancelled) setSlots([]);
      })
      .finally(() => {
        if (!cancelled) setSlotsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [doctor]);

  const dayGroups = useMemo(() => groupByDay(slots), [slots]);

  if (loading) {
    return (
      <div className="container-page py-10">
        <SkeletonList count={4} />
      </div>
    );
  }

  if (error || !doctor) {
    return (
      <div className="container-page py-10">
        <ErrorState
          title="We could not load this profile"
          description={error instanceof Error ? error.message : "The doctor could not be found."}
          onRetry={load}
        />
      </div>
    );
  }

  const hasIntegration =
    doctor.providerIntegrationStatus === "CONNECTED" ||
    doctor.providerIntegrationStatus === "DEMONSTRATION";

  return (
    <div className="container-page py-8">
      <Link
        to="/doctors"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to doctor search
      </Link>

      <div className="mb-5">
        <DemoNotice>
          This is a demonstration doctor profile. It does not represent a real practitioner, and
          any availability shown below is generated sample data rather than a real schedule.
        </DemoNotice>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-azure-600 text-xl font-bold text-white">
                {doctor.name
                  .replace(/^\s*Dr\.\s*/i, "")
                  .split(" ")
                  .map((part) => part[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-navy-900">{doctor.name}</h1>
                  <VerificationBadge status={doctor.verificationStatus} />
                </div>
                <p className="mt-1 text-lg text-brand-700">{doctor.specialty}</p>

                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <div className="flex items-start gap-2">
                    <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" aria-hidden="true" />
                    <div>
                      <dt className="sr-only">Qualifications</dt>
                      <dd className="text-navy-700">
                        {doctor.qualificationVerified ? (
                          doctor.qualifications
                        ) : (
                          <span className="text-navy-500">
                            {doctor.qualifications} — not yet verified against a source
                          </span>
                        )}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" aria-hidden="true" />
                    <div>
                      <dt className="sr-only">Hospital</dt>
                      <dd className="text-navy-700">
                        <Link
                          to={`/hospitals/${doctor.hospitalId}`}
                          className="hover:text-brand-700"
                        >
                          {doctor.hospitalName}
                        </Link>
                        <br />
                        <span className="text-xs text-navy-500">{doctor.locality}</span>
                      </dd>
                    </div>
                  </div>

                  {doctor.yearsOfExperience != null && (
                    <div className="flex items-start gap-2">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" aria-hidden="true" />
                      <div>
                        <dt>Experience</dt>
                        <dd className="text-navy-700">{doctor.yearsOfExperience} years</dd>
                      </div>
                    </div>
                  )}

                  {doctor.languages.length > 0 && (
                    <div className="flex items-start gap-2">
                      <Languages className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" aria-hidden="true" />
                      <div>
                        <dt>Languages</dt>
                        <dd className="text-navy-700">{doctor.languages.join(", ")}</dd>
                      </div>
                    </div>
                  )}
                </dl>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {doctor.consultationTypes.map((type) => (
                    <Badge key={type} tone="azure">
                      {type === "IN_PERSON" ? "In person" : "Video consultation"}
                    </Badge>
                  ))}
                  <IntegrationBadge status={doctor.providerIntegrationStatus} />
                </div>
              </div>
            </div>
          </Card>

          {/* Availability */}
          <Card>
            <CardHeader
              title="Availability"
              description="Times below are returned by a connected provider integration."
            />
            <CardBody>
              {!hasIntegration && (
                <Alert tone="info" title="No live availability for this profile">
                  <p className="leading-relaxed">
                    This doctor has no connected provider integration, so no appointment times can
                    be shown. You can contact the hospital directly, use their official booking
                    page where one is listed, or join the hospital's waitlist.
                  </p>
                </Alert>
              )}

              {hasIntegration && slotsLoading && <SkeletonList count={2} />}

              {hasIntegration && !slotsLoading && slots.length === 0 && (
                <Alert tone="warning" title="No open slots in the next 10 days">
                  <p className="leading-relaxed">
                    The provider reports no available times in this window. Join the waitlist and
                    you will be notified if an opening appears.
                  </p>
                </Alert>
              )}

              {hasIntegration && !slotsLoading && slots.length > 0 && (
                <>
                  {doctor.providerIntegrationStatus === "DEMONSTRATION" && (
                    <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                      These times come from a demonstration integration and are not real
                      availability. No real appointment can be made through them.
                    </p>
                  )}

                  <div className="space-y-5">
                    {dayGroups.map((group) => (
                      <div key={group.day}>
                        <h3 className="text-sm font-semibold text-navy-900">
                          {formatLongDate(group.day)}
                        </h3>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {group.slots.map((slot) => (
                            <Link
                              key={slot.id}
                              to={`/patient/appointments/book?hospitalId=${doctor.hospitalId}&doctorId=${doctor.id}&slotId=${slot.id}`}
                            >
                              <span className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-sm font-medium text-navy-800 transition-colors hover:border-brand-400 hover:bg-brand-50">
                                <Clock className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                                {formatTime(slot.start)}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardBody>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader title="Book or enquire" />
            <CardBody className="space-y-3">
              <Link to={`/patient/appointments/book?hospitalId=${doctor.hospitalId}&doctorId=${doctor.id}`}>
                <Button fullWidth iconLeft={<CalendarPlus className="h-4 w-4" aria-hidden="true" />}>
                  Book an appointment
                </Button>
              </Link>

              {doctor.externalBookingUrl && (
                <a href={doctor.externalBookingUrl} target="_blank" rel="noopener noreferrer">
                  <Button
                    variant="outline"
                    fullWidth
                    iconLeft={<ExternalLink className="h-4 w-4" aria-hidden="true" />}
                  >
                    Book on official site
                  </Button>
                </a>
              )}

              <Link to={`/hospitals/${doctor.hospitalId}`}>
                <Button variant="outline" fullWidth iconLeft={<Calendar className="h-4 w-4" aria-hidden="true" />}>
                  View hospital
                </Button>
              </Link>

              <p className="text-xs leading-relaxed text-navy-500">
                Booking is only confirmed once the hospital or provider confirms it. Until then you
                will see the request as pending.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Data provenance" />
            <CardBody className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Source</p>
                <p className="mt-1 text-navy-800">{doctor.dataSource}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Last verified</p>
                <p className="mt-1 text-navy-800">{formatDate(doctor.lastVerifiedAt)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Record type</p>
                <p className="mt-1">
                  <VerificationBadge status={doctor.verificationStatus} />
                </p>
              </div>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
