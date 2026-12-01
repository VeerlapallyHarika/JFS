import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, CalendarPlus, ChevronRight, History } from "lucide-react";
import {
  AppointmentStatusBadge,
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  ErrorState,
  SkeletonList,
  Tabs,
  TabPanel,
  WaitlistStatusBadge,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DemoNotice } from "@/components/common/Notices";
import { appointmentService, waitlistService } from "@/services";
import type { Appointment, WaitlistEntry } from "@/types";
import { formatDateTime, formatDate } from "@/lib/format";

type TabId = "upcoming" | "past" | "waitlist";

/**
 * Patient appointments.
 *
 * Statuses displayed here are read from the service response only — a booking
 * never appears as confirmed because of something the UI did.
 */
export function PatientAppointmentsPage() {
  const [tab, setTab] = useState<TabId>("upcoming");
  const [upcoming, setUpcoming] = useState<Appointment[] | null>(null);
  const [past, setPast] = useState<Appointment[] | null>(null);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      appointmentService.getMyAppointments("upcoming"),
      appointmentService.getMyAppointments("past"),
      waitlistService.getMyWaitlist().catch(() => [] as WaitlistEntry[]),
    ])
      .then(([upcomingData, pastData, waitlistData]) => {
        if (cancelled) return;
        setUpcoming(upcomingData);
        setPast(pastData);
        setWaitlist(waitlistData);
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

  function renderAppointmentList(items: Appointment[], emptyMessage: string) {
    if (items.length === 0) {
      return (
        <EmptyState
          icon={<CalendarCheck className="h-6 w-6" aria-hidden="true" />}
          title="Nothing here"
          description={emptyMessage}
          action={
            tab === "upcoming" ? (
              <Link to="/patient/appointments/book">
                <Button size="sm" iconLeft={<CalendarPlus className="h-4 w-4" aria-hidden="true" />}>
                  Book an appointment
                </Button>
              </Link>
            ) : undefined
          }
        />
      );
    }

    return (
      <ul className="space-y-3">
        {items.map((appointment) => (
          <li key={appointment.id}>
            <Link to={`/patient/appointments/${appointment.id}`}>
              <Card className="card-hover">
                <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-navy-900">
                        {appointment.doctorName ?? `Any available ${appointment.specialty} clinician`}
                      </h3>
                      <AppointmentStatusBadge status={appointment.status} />
                      {appointment.demoData && (
                        <Badge tone="amber">Demo booking</Badge>
                      )}
                    </div>
                    <p className="mt-1 truncate text-sm text-navy-600">
                      {appointment.hospitalName} · {appointment.locality} · {appointment.specialty}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-navy-500">
                      <span>{formatDateTime(appointment.start)}</span>
                      <span>
                        {appointment.consultationType === "IN_PERSON" ? "In person" : "Video"}
                      </span>
                      <span>Ref {appointment.reference}</span>
                      <span>
                        Channel:{" "}
                        {appointment.bookingChannel === "LIVE_INTEGRATION"
                          ? "live provider"
                          : appointment.bookingChannel === "EXTERNAL_REFERRAL"
                            ? "external referral"
                            : "demonstration"}
                      </span>
                    </div>
                    {appointment.status === "PENDING" && (
                      <p className="mt-2 text-xs font-medium text-amber-800">
                        Awaiting hospital confirmation — please do not travel until confirmed.
                      </p>
                    )}
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-navy-400" aria-hidden="true" />
                </CardBody>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  function renderWaitlist(entries: WaitlistEntry[]) {
    if (entries.length === 0) {
      return (
        <EmptyState
          icon={<History className="h-6 w-6" aria-hidden="true" />}
          title="You are not on any waitlist"
          description="When a hospital has no open slots, you can join a waitlist and be notified if an opening appears."
          action={
            <Link to="/hospitals">
              <Button size="sm">Find hospitals</Button>
            </Link>
          }
        />
      );
    }

    return (
      <ul className="space-y-3">
        {entries.map((entry) => (
          <li key={entry.id}>
            <Card>
              <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-navy-900">
                      {entry.doctorName ?? entry.specialty}
                    </h3>
                    <WaitlistStatusBadge status={entry.status} />
                    {entry.demoData && <Badge tone="amber">Demo</Badge>}
                  </div>
                  <p className="mt-1 truncate text-sm text-navy-600">{entry.hospitalName}</p>
                  <p className="mt-1.5 text-xs text-navy-500">
                    Preferred {formatDate(entry.preferredDateRange.from)} –{" "}
                    {formatDate(entry.preferredDateRange.to)} ·{" "}
                    {entry.preferredTimeBands.join(", ")}
                    {entry.position != null ? ` · position #${entry.position}` : ""}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(event) => {
                    event.preventDefault();
                    void waitlistService
                      .leaveWaitlist(entry.id)
                      .then(() => {
                        setWaitlist((current) =>
                          (current ?? []).map((w) =>
                            w.id === entry.id ? { ...w, status: "CANCELLED" as const } : w,
                          ),
                        );
                      })
                      .catch(() => undefined);
                  }}
                >
                  Leave waitlist
                </Button>
              </CardBody>
            </Card>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div>
      <PageHeader
        title="My appointments"
        description="Upcoming and past appointments, plus any waitlists you have joined."
        actions={
          <Link to="/patient/appointments/book">
            <Button iconLeft={<CalendarPlus className="h-4 w-4" aria-hidden="true" />}>
              Book appointment
            </Button>
          </Link>
        }
      />

      <div className="mb-6">
        <DemoNotice>
          Bookings in this build are demonstration records created against sample hospital data.
        </DemoNotice>
      </div>

      <Tabs
        label="Appointment views"
        active={tab}
        onChange={(id) => setTab(id as TabId)}
        items={[
          { id: "upcoming", label: "Upcoming", count: upcoming?.length },
          { id: "past", label: "Past", count: past?.length },
          { id: "waitlist", label: "Waitlist", count: waitlist?.length },
        ]}
      />

      <div className="mt-5">
        {loading && <SkeletonList count={3} />}

        {!loading && !!error && (
          <ErrorState
            title="We could not load your appointments"
            description={error instanceof Error ? error.message : "Something went wrong."}
            onRetry={load}
          />
        )}

        {!loading && !error && (
          <>
            <TabPanel id="upcoming" active={tab}>
              {upcoming && renderAppointmentList(upcoming, "You have no upcoming appointments.")}
            </TabPanel>
            <TabPanel id="past" active={tab}>
              {past &&
                renderAppointmentList(past, "Your completed and cancelled appointments will appear here.")}
            </TabPanel>
            <TabPanel id="waitlist" active={tab}>
              {waitlist && renderWaitlist(waitlist)}
            </TabPanel>
          </>
        )}
      </div>
    </div>
  );
}
