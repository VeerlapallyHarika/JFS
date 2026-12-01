import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FileBarChart, Lock } from "lucide-react";
import {
  Alert,
  Card,
  CardBody,
  CardHeader,
  StatCard,
  SkeletonCard,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DataState } from "@/components/common/DataState";
import { appointmentService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import type { Appointment, AppointmentStatus } from "@/types";

const FALLBACK_HOSPITAL_ID = "hosp-demo-001";
const PAGE_SIZE = 200;

const STATUS_ORDER: AppointmentStatus[] = [
  "CONFIRMED",
  "PENDING",
  "COMPLETED",
  "CANCELLED",
  "WAITLISTED",
  "REJECTED",
];

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  CONFIRMED: "Confirmed",
  PENDING: "Pending",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  WAITLISTED: "Waitlisted",
  REJECTED: "Rejected",
};

export function HospitalReportsPage() {
  const { user } = useAuth();
  const hospitalId = user?.hospitalId ?? FALLBACK_HOSPITAL_ID;

  const [appointments, setAppointments] = useState<Appointment[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    appointmentService
      .getAllAppointments({ hospitalId, pageSize: PAGE_SIZE })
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

  const byStatus = useMemo(() => {
    const counts = new Map<AppointmentStatus, number>();
    (appointments ?? []).forEach((appointment) => {
      counts.set(appointment.status, (counts.get(appointment.status) ?? 0) + 1);
    });
    return counts;
  }, [appointments]);

  const bySpecialty = useMemo(() => {
    const counts = new Map<string, number>();
    (appointments ?? []).forEach((appointment) => {
      counts.set(appointment.specialty, (counts.get(appointment.specialty) ?? 0) + 1);
    });
    return [...counts.entries()]
      .map(([specialty, count]) => ({ specialty, count }))
      .sort((a, b) => b.count - a.count);
  }, [appointments]);

  return (
    <div>
      <PageHeader
        title="Operational reports"
        description="Booking volumes and status breakdowns computed from this hospital's appointment records."
      />

      <Alert tone="info" title="Clinical reports are not available here">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Access boundary
        </span>
        <p className="mt-1">
          Hospital administrators can see operational booking data only. Detailed clinical reports,
          assessments and medical records stay with the patient and their treating clinician and are
          not exposed to this workspace.
        </p>
      </Alert>

      <div className="mt-6">
        <DataState
          loading={loading}
          error={error}
          data={appointments}
          onRetry={load}
          emptyTitle="No appointment data yet"
          emptyDescription="Once this hospital has bookings, operational totals and charts will appear here."
          loadingFallback={
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <SkeletonCard key={index} lines={1} />
              ))}
            </div>
          }
        >
          {(items) => (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label="Total appointments"
                  value={items.length}
                  hint="All records for this hospital"
                  tone="navy"
                  icon={<FileBarChart className="h-5 w-5" aria-hidden="true" />}
                />
                <StatCard
                  label="Confirmed"
                  value={byStatus.get("CONFIRMED") ?? 0}
                  hint="Accepted by the provider"
                  tone="brand"
                />
                <StatCard
                  label="Pending"
                  value={byStatus.get("PENDING") ?? 0}
                  hint="Awaiting confirmation"
                  tone="amber"
                />
                <StatCard
                  label="Cancelled"
                  value={byStatus.get("CANCELLED") ?? 0}
                  hint="Cancelled bookings"
                  tone="azure"
                />
              </div>

              <Card>
                <CardHeader
                  title="Status breakdown"
                  description="Count of appointments in every status returned by the service."
                />
                <CardBody>
                  <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                    {STATUS_ORDER.map((status) => (
                      <div key={status}>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                          {STATUS_LABELS[status]}
                        </dt>
                        <dd className="mt-1 text-2xl font-bold tracking-tight text-navy-900">
                          {byStatus.get(status) ?? 0}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </CardBody>
              </Card>

              <Card>
                <CardHeader
                  title="Appointments per specialty"
                  description="How bookings are distributed across specialties at this hospital."
                />
                <CardBody>
                  <div role="img" aria-label="Bar chart of appointment counts per specialty">
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart
                        data={bySpecialty}
                        margin={{ top: 8, right: 8, left: -16, bottom: 32 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e9f0" vertical={false} />
                        <XAxis
                          dataKey="specialty"
                          angle={-20}
                          textAnchor="end"
                          height={64}
                          interval={0}
                          tick={{ fontSize: 11, fill: "#475569" }}
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#0f766e" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="mt-3 text-sm text-navy-500">
                    Figures are derived from appointment records returned by the appointment service
                    — no values are estimated or projected.
                  </p>
                </CardBody>
              </Card>
            </div>
          )}
        </DataState>
      </div>
    </div>
  );
}
