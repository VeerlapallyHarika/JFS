import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck2, CalendarClock, CalendarDays, Clock } from "lucide-react";
import {
  Alert,
  AppointmentStatusBadge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DemoBadge,
  EmptyState,
  ErrorState,
  SkeletonList,
  StatCard,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { appointmentService, doctorService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import type { Appointment, Doctor } from "@/types";
import { formatDate, formatTime } from "@/lib/format";

const CONSULTATION_LABELS: Record<Appointment["consultationType"], string> = {
  IN_PERSON: "In person",
  VIDEO: "Video",
};

/** Seven days starting with today, as ISO strings of local midnight. */
function nextSevenDayIso(): string[] {
  const days: string[] = [];
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  for (let i = 0; i < 7; i += 1) {
    days.push(cursor.toISOString());
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function DoctorOverviewPage() {
  const { user } = useAuth();
  const doctorId = user?.doctorId;

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [dayLists, setDayLists] = useState<Appointment[][] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    if (!doctorId) {
      setDayLists(null);
      setError(new Error("This account is not linked to a provider profile."));
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }

    const dates = nextSevenDayIso();

    Promise.all([
      Promise.all(dates.map((iso) => appointmentService.getDoctorAppointments(iso))),
      doctorService.getDoctor(doctorId),
    ])
      .then(([dayListsResult, doctorResult]) => {
        if (cancelled) return;
        setDayLists(dayListsResult);
        setDoctor(doctorResult);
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

  useEffect(() => load(), [load]);

  const todayList = dayLists?.[0] ?? [];
  const weekCount = dayLists ? dayLists.reduce((sum, list) => sum + list.length, 0) : 0;
  const displayName = doctor?.name ?? user?.fullName ?? "Doctor";
  const lastDay = new Date();
  lastDay.setHours(0, 0, 0, 0);
  lastDay.setDate(lastDay.getDate() + 6);

  return (
    <div>
      <PageHeader
        title={`${greetingForHour(new Date().getHours())}, ${displayName}`}
        description="Your appointments for today and the coming week, counted directly from the records the appointment service returns."
        actions={
          <Link to="/doctor/appointments">
            <Button
              variant="outline"
              iconLeft={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
            >
              All appointments
            </Button>
          </Link>
        }
      />

      {loading && <SkeletonList count={4} />}

      {!loading && !!error && (
        <ErrorState
          title="We could not load your overview"
          description={error instanceof Error ? error.message : "Something went wrong."}
          onRetry={load}
        />
      )}

      {!loading && !error && dayLists && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard
              label="Appointments today"
              value={todayList.length}
              hint={formatDate(new Date())}
              icon={<CalendarCheck2 className="h-5 w-5" aria-hidden="true" />}
              tone="brand"
            />
            <StatCard
              label="Appointments, next 7 days"
              value={weekCount}
              hint={`Today through ${formatDate(lastDay)}`}
              icon={<CalendarClock className="h-5 w-5" aria-hidden="true" />}
              tone="azure"
            />
          </div>

          <Card>
            <CardHeader
              title="Today's appointments"
              description="Bookings on your schedule for the current day, with the status returned by the service."
              icon={<Clock className="h-5 w-5" aria-hidden="true" />}
              actions={
                <Link to="/doctor/appointments">
                  <Button variant="outline" size="sm">
                    View all
                  </Button>
                </Link>
              }
            />
            <CardBody>
              {todayList.length === 0 ? (
                <EmptyState
                  icon={<CalendarCheck2 className="h-6 w-6" aria-hidden="true" />}
                  title="Nothing scheduled today"
                  description="There are no appointments starting today on your schedule. Upcoming bookings appear on the appointments page."
                  action={
                    <Link to="/doctor/schedule">
                      <Button variant="outline">Check your schedule</Button>
                    </Link>
                  }
                />
              ) : (
                <ul className="divide-y divide-navy-100" role="status">
                  {todayList.map((appointment) => (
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
                          {appointment.patientName ?? "Patient name not disclosed"} ·{" "}
                          {appointment.specialty} ·{" "}
                          {CONSULTATION_LABELS[appointment.consultationType]}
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

          <Alert tone="info" title="Patient records stay private">
            Patient records are only visible where an explicit sharing authorisation exists. This
            workspace shows appointment information only — clinical reports, assessment results,
            symptoms and lab values are never shown to a doctor unless the patient grants consent
            for sharing with a provider. In this demonstration no such consent has been granted, so
            no clinical content appears anywhere in your workspace.
          </Alert>
        </div>
      )}
    </div>
  );
}
