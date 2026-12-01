import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  CalendarCheck,
  FileText,
  HeartPulse,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  Alert,
  AppointmentStatusBadge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ErrorState,
  SkeletonList,
  StatCard,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { OutcomeBadge } from "@/components/common/OutcomeBadge";
import { useAuth } from "@/context/AuthContext";
import {
  appointmentService,
  assessmentService,
  consentService,
  notificationService,
  reportService,
} from "@/services";
import type { Appointment, Assessment, AppNotification, ConsentRecord, MedicalReport } from "@/types";
import { formatDateTime, formatRelativeTime } from "@/lib/format";
import { IS_MOCK } from "@/config/env";

interface DashboardData {
  assessments: Assessment[];
  reports: MedicalReport[];
  upcoming: Appointment[];
  notifications: AppNotification[];
  consents: ConsentRecord[];
}

/**
 * Patient overview.
 *
 * Sensitive clinical findings are never shown in dashboard previews — the
 * recent-assessments card shows only the recommended next-step headline, and
 * the full result sits behind the assessment detail route which is itself
 * access-controlled.
 */
export function PatientOverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      assessmentService.getMyAssessments().catch(() => [] as Assessment[]),
      reportService.getMyReports().catch(() => [] as MedicalReport[]),
      appointmentService.getMyAppointments("upcoming").catch(() => [] as Appointment[]),
      notificationService.getMyNotifications().catch(() => [] as AppNotification[]),
      consentService.getMyConsents().catch(() => [] as ConsentRecord[]),
    ])
      .then(([assessments, reports, upcoming, notifications, consents]) => {
        if (cancelled) return;
        setData({ assessments, reports, upcoming, notifications, consents });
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

  const firstName = user?.fullName.split(" ")[0] ?? "there";

  if (loading) {
    return (
      <div>
        <SkeletonList count={4} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div>
        <ErrorState
          title="We could not load your dashboard"
          description={error instanceof Error ? error.message : "Something went wrong."}
          onRetry={load}
        />
      </div>
    );
  }

  const unreadNotifications = data.notifications.filter((n) => !n.read).length;
  const sharingConsent = data.consents.find((c) => c.type === "SHARING_WITH_PROVIDER");
  const sharingBlocked = sharingConsent ? sharingConsent.status !== "GRANTED" : true;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="Here is the current state of your assessments, reports and appointments."
      />

      {/* Start assessment */}
      <Card className="overflow-hidden">
        <CardBody className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl gradient-brand text-white">
              <HeartPulse className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-navy-900">Start a new health assessment</h2>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-navy-600">
                Describe how you are feeling and get a structured next step, with the factors
                behind it and what to watch for. It begins with an emergency check.
              </p>
            </div>
          </div>
          <Link to="/patient/assessments/new">
            <Button iconLeft={<Plus className="h-4 w-4" aria-hidden="true" />}>Start assessment</Button>
          </Link>
        </CardBody>
      </Card>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Assessments"
          value={data.assessments.length}
          hint="Completed to date"
          icon={<Sparkles className="h-5 w-5" aria-hidden="true" />}
          tone="brand"
        />
        <StatCard
          label="Medical reports"
          value={data.reports.length}
          hint="Uploaded documents"
          icon={<FileText className="h-5 w-5" aria-hidden="true" />}
          tone="azure"
        />
        <StatCard
          label="Upcoming appointments"
          value={data.upcoming.length}
          hint="Confirmed or pending"
          icon={<CalendarCheck className="h-5 w-5" aria-hidden="true" />}
          tone="navy"
        />
        <StatCard
          label="Unread notifications"
          value={unreadNotifications}
          hint="In your notification centre"
          icon={<Bell className="h-5 w-5" aria-hidden="true" />}
          tone="amber"
        />
      </div>

      {/* Consent shortcut */}
      {sharingBlocked && (
        <Alert
          tone="warning"
          title="Sharing reports with providers is turned off"
          actions={
            <Link to="/patient/privacy">
              <Button size="sm" variant="outline">
                Review consent settings
              </Button>
            </Link>
          }
        >
          <p className="leading-relaxed">
            You cannot share reports with a hospital or doctor until you grant the provider-sharing
            consent. You can change this at any time.
          </p>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent assessments */}
        <Card>
          <CardHeader
            title="Recent assessments"
            description="Only the recommended next step is previewed here."
            actions={
              <Link to="/patient/assessments" className="text-sm font-semibold text-brand-700 hover:underline">
                View all
              </Link>
            }
          />
          <CardBody>
            {data.assessments.length === 0 ? (
              <EmptyState
                icon={<Sparkles className="h-6 w-6" aria-hidden="true" />}
                title="No assessments yet"
                description="Complete one to understand what you are experiencing and what to do next."
                action={
                  <Link to="/patient/assessments/new">
                    <Button size="sm">Start an assessment</Button>
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-navy-100">
                {data.assessments.slice(0, 3).map((assessment) => (
                  <li key={assessment.id} className="py-3 first:pt-0 last:pb-0">
                    <Link to={`/patient/assessments/${assessment.id}`} className="group block">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-navy-900 group-hover:text-brand-700">
                            {assessment.result?.headline ?? "Assessment in progress"}
                          </p>
                          <p className="mt-1 text-xs text-navy-500">
                            {formatRelativeTime(assessment.createdAt)}
                          </p>
                        </div>
                        {assessment.result && <OutcomeBadge outcome={assessment.result.outcome} />}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        {/* Upcoming appointments */}
        <Card>
          <CardHeader
            title="Upcoming appointments"
            actions={
              <Link
                to="/patient/appointments"
                className="text-sm font-semibold text-brand-700 hover:underline"
              >
                View all
              </Link>
            }
          />
          <CardBody>
            {data.upcoming.length === 0 ? (
              <EmptyState
                icon={<CalendarCheck className="h-6 w-6" aria-hidden="true" />}
                title="No upcoming appointments"
                description="Find a hospital or doctor and book a time that suits you."
                action={
                  <Link to="/hospitals">
                    <Button size="sm">Find hospitals</Button>
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-navy-100">
                {data.upcoming.slice(0, 3).map((appointment) => (
                  <li key={appointment.id} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      to={`/patient/appointments/${appointment.id}`}
                      className="group block"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-navy-900 group-hover:text-brand-700">
                            {appointment.doctorName ?? appointment.specialty}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-navy-500">
                            {appointment.hospitalName} · {appointment.locality}
                          </p>
                          <p className="mt-0.5 text-xs text-navy-500">
                            {formatDateTime(appointment.start)}
                          </p>
                        </div>
                        <AppointmentStatusBadge status={appointment.status} />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <Link to="/patient/appointments/book" className="mt-4 block">
              <Button variant="outline" fullWidth iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                Book a new appointment
              </Button>
            </Link>
          </CardBody>
        </Card>

        {/* Reports */}
        <Card>
          <CardHeader
            title="Uploaded reports"
            actions={
              <Link to="/patient/reports" className="text-sm font-semibold text-brand-700 hover:underline">
                Manage
              </Link>
            }
          />
          <CardBody>
            {data.reports.length === 0 ? (
              <EmptyState
                icon={<FileText className="h-6 w-6" aria-hidden="true" />}
                title="No reports uploaded"
                description="Upload a PDF, JPG or PNG report to see its values laid out clearly."
                action={
                  <Link to="/patient/reports">
                    <Button size="sm">Upload a report</Button>
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-navy-100">
                {data.reports.slice(0, 3).map((report) => (
                  <li key={report.id} className="py-3 first:pt-0 last:pb-0">
                    <Link to="/patient/reports" className="group block">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-navy-900 group-hover:text-brand-700">
                            {report.title}
                          </p>
                          <p className="mt-0.5 text-xs text-navy-500">
                            {report.fileName} · {formatRelativeTime(report.uploadedAt)}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full border border-navy-200 bg-navy-50 px-2 py-0.5 text-xs font-semibold capitalize text-navy-700">
                          {report.status.replace(/_/g, " ").toLowerCase()}
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        {/* Follow-up actions + notifications */}
        <Card>
          <CardHeader title="Recommended follow-up" />
          <CardBody className="space-y-3">
            {sharingBlocked && (
              <Link to="/patient/privacy" className="block">
                <div className="flex items-start gap-3 rounded-xl border border-navy-200 p-4 transition-colors hover:border-brand-300 hover:bg-brand-50/50">
                  <Lock className="mt-0.5 h-5 w-5 shrink-0 text-navy-500" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-navy-900">
                      Review your sharing consent
                    </p>
                    <p className="mt-0.5 text-sm text-navy-600">
                      Provider sharing is currently off. Turn it on if you want to share reports
                      when booking.
                    </p>
                  </div>
                </div>
              </Link>
            )}

            <Link to="/patient/notifications" className="block">
              <div className="flex items-start gap-3 rounded-xl border border-navy-200 p-4 transition-colors hover:border-brand-300 hover:bg-brand-50/50">
                <Bell className="mt-0.5 h-5 w-5 shrink-0 text-navy-500" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-navy-900">
                    Notification centre
                    {unreadNotifications > 0 && (
                      <span className="ml-2 rounded-full bg-red-100 px-1.5 py-0.5 text-xs font-bold text-red-700">
                        {unreadNotifications} unread
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-sm text-navy-600">
                    Booking updates, reminders and waitlist offers.
                  </p>
                </div>
              </div>
            </Link>

            <Link to="/patient/profile" className="block">
              <div className="flex items-start gap-3 rounded-xl border border-navy-200 p-4 transition-colors hover:border-brand-300 hover:bg-brand-50/50">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-navy-500" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-navy-900">Complete your profile</p>
                  <p className="mt-0.5 text-sm text-navy-600">
                    Age, allergies and medications help the safety rules judge urgency better.
                  </p>
                </div>
              </div>
            </Link>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
