import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarCheck2,
  CalendarClock,
  Clock,
  Hourglass,
  Plug,
  Stethoscope,
} from "lucide-react";
import {
  AppointmentStatusBadge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DemoBadge,
  EmptyState,
  IntegrationBadge,
  SkeletonCard,
  StatCard,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DataState } from "@/components/common/DataState";
import { appointmentService, doctorService, hospitalService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import type { Appointment, Doctor, Hospital } from "@/types";
import { formatTime } from "@/lib/format";

const FALLBACK_HOSPITAL_ID = "hosp-demo-001";
const PAGE_SIZE = 200;

interface OverviewData {
  hospital: Hospital;
  appointments: Appointment[];
  doctors: Doctor[];
}

const INTEGRATION_NOTES: Record<Hospital["providerIntegrationStatus"], string> = {
  NOT_CONNECTED:
    "No provider integration is connected yet. Bookings are recorded as requests and shown with their real status from the service.",
  CONNECTED:
    "A provider integration is connected, so confirmed statuses and references come directly from the provider.",
  DEGRADED:
    "The provider integration is reporting problems. Statuses may lag behind the provider until sync recovers.",
  DEMONSTRATION:
    "This hospital runs a demonstration integration. Slots and statuses are sample content, not live availability.",
};

function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function HospitalAdminOverviewPage() {
  const { user } = useAuth();
  const hospitalId = user?.hospitalId ?? FALLBACK_HOSPITAL_ID;

  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      hospitalService.getHospital(hospitalId),
      appointmentService.getAllAppointments({ hospitalId, pageSize: PAGE_SIZE }),
      doctorService.getDoctorsForHospital(hospitalId),
    ])
      .then(([hospital, appointmentPage, doctors]) => {
        if (cancelled) return;
        setData({ hospital, appointments: appointmentPage.items, doctors });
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

  const todaysSchedule = useMemo(() => {
    if (!data) return [];
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = dayStart.getTime() + 86_400_000;
    return data.appointments
      .filter((a) => {
        const start = new Date(a.start).getTime();
        return start >= dayStart.getTime() && start < dayEnd;
      })
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  }, [data]);

  const adminFirstName = user?.fullName?.split(" ")[0] ?? "Administrator";
  const greeting = greetingForHour(new Date().getHours());

  return (
    <div>
      <PageHeader
        title={`${greeting}, ${adminFirstName}`}
        description={
          data
            ? `Operational summary for ${data.hospital.name}. All figures below are computed from the records returned by the platform services.`
            : "Operational summary for your hospital."
        }
        actions={
          <Link to="/admin/hospital/appointments">
            <Button variant="outline">View appointments</Button>
          </Link>
        }
      />

      <DataState
        loading={loading}
        error={error}
        data={data}
        onRetry={load}
        emptyTitle="Hospital profile not available"
        emptyDescription="No hospital profile was returned for your account. Please contact platform support."
        loadingFallback={
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <SkeletonCard key={index} lines={1} />
            ))}
          </div>
        }
      >
        {(summary) => {
          const confirmed = summary.appointments.filter((a) => a.status === "CONFIRMED").length;
          const pending = summary.appointments.filter((a) => a.status === "PENDING").length;
          const waitlisted = summary.appointments.filter((a) => a.status === "WAITLISTED").length;

          return (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label="Confirmed appointments"
                  value={confirmed}
                  hint="Status confirmed by the service"
                  icon={<CalendarCheck2 className="h-5 w-5" aria-hidden="true" />}
                  tone="brand"
                />
                <StatCard
                  label="Pending requests"
                  value={pending}
                  hint="Awaiting provider confirmation"
                  icon={<CalendarClock className="h-5 w-5" aria-hidden="true" />}
                  tone="amber"
                />
                <StatCard
                  label="Waitlisted bookings"
                  value={waitlisted}
                  hint="Patients waiting for an opening"
                  icon={<Hourglass className="h-5 w-5" aria-hidden="true" />}
                  tone="azure"
                />
                <StatCard
                  label="Doctors listed"
                  value={summary.doctors.length}
                  hint="Providers on this hospital's roster"
                  icon={<Stethoscope className="h-5 w-5" aria-hidden="true" />}
                  tone="navy"
                />
              </div>

              <Card>
                <CardHeader
                  title="Today's schedule"
                  description={`Appointments at ${summary.hospital.name} starting today.`}
                  icon={<Clock className="h-5 w-5" aria-hidden="true" />}
                  actions={
                    <Link to="/admin/hospital/appointments">
                      <Button variant="outline" size="sm">
                        View all
                      </Button>
                    </Link>
                  }
                />
                <CardBody>
                  {todaysSchedule.length === 0 ? (
                    <EmptyState
                      title="Nothing scheduled today"
                      description="There are no appointments starting today for this hospital. Upcoming bookings appear on the appointments page."
                    />
                  ) : (
                    <ul className="divide-y divide-navy-100">
                      {todaysSchedule.map((appointment) => (
                        <li
                          key={appointment.id}
                          className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                              <Clock className="h-4 w-4 shrink-0 text-navy-400" aria-hidden="true" />
                              {formatTime(appointment.start)}
                              <span className="font-normal text-navy-500">
                                – {formatTime(appointment.end)}
                              </span>
                            </p>
                            <p className="mt-0.5 truncate text-sm text-navy-600">
                              {appointment.doctorName ?? "Hospital roster"} · {appointment.specialty}
                              {appointment.patientName ? ` · ${appointment.patientName}` : ""}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            {appointment.demoData && <DemoBadge />}
                            <AppointmentStatusBadge status={appointment.status} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardBody>
              </Card>

              <Card>
                <CardHeader
                  title="Integration status"
                  description="How bookings reach this hospital."
                  icon={<Plug className="h-5 w-5" aria-hidden="true" />}
                />
                <CardBody>
                  <div className="flex flex-wrap items-center gap-3">
                    <IntegrationBadge status={summary.hospital.providerIntegrationStatus} />
                    {summary.hospital.demoData && <DemoBadge />}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-navy-600">
                    {INTEGRATION_NOTES[summary.hospital.providerIntegrationStatus]}
                  </p>
                  <p className="mt-2 text-sm text-navy-500">
                    Directory verification: see the hospital profile page for the data source and
                    last verification date.
                  </p>
                </CardBody>
              </Card>
            </div>
          );
        }}
      </DataState>
    </div>
  );
}
