import { useCallback, useEffect, useMemo, useState } from "react";
import { FileText, Lock, ShieldAlert, ShieldCheck, Users } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  DemoBadge,
  Dialog,
  SkeletonList,
  Table,
  type Column,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DataState } from "@/components/common/DataState";
import { appointmentService, reportService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import type { Appointment, MedicalReport } from "@/types";
import { formatDate, formatDateTime, formatTime } from "@/lib/format";

const CONSULTATION_LABELS: Record<Appointment["consultationType"], string> = {
  IN_PERSON: "In person",
  VIDEO: "Video",
};

interface SharedPatient {
  key: string;
  name: string;
  appointments: Appointment[];
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values));
}

/** Today at local midnight, as an ISO timestamp the service resolves to today. */
function todayIso(): string {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

export function DoctorPatientsPage() {
  const { user } = useAuth();
  const doctorId = user?.doctorId;

  const [appointments, setAppointments] = useState<Appointment[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [selectedPatient, setSelectedPatient] = useState<SharedPatient | null>(null);
  const [patientReports, setPatientReports] = useState<MedicalReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);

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
      .getDoctorAppointments(todayIso())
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
  }, [doctorId]);

  useEffect(() => load(), [load]);

  async function openPatientDetails(patient: SharedPatient) {
    setSelectedPatient(patient);
    setLoadingReports(true);
    setPatientReports([]);
    const patientId = patient.appointments[0]?.patientId;
    if (patientId) {
      try {
        const reports = await reportService.getSharedReportsForPatient(patientId, user?.hospitalId);
        setPatientReports(reports);
      } catch {
        setPatientReports([]);
      } finally {
        setLoadingReports(false);
      }
    } else {
      setLoadingReports(false);
    }
  }

  const patients = useMemo<SharedPatient[]>(() => {
    if (!appointments) return [];
    const byPatient = new Map<string, SharedPatient>();
    for (const appointment of appointments) {
      const key = appointment.patientId || appointment.patientName || appointment.id;
      const name = appointment.patientName ?? "Name not disclosed";
      const existing = byPatient.get(key);
      if (existing) {
        existing.appointments.push(appointment);
      } else {
        byPatient.set(key, { key, name, appointments: [appointment] });
      }
    }
    return Array.from(byPatient.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [appointments]);

  const columns: Array<Column<SharedPatient>> = [
    {
      key: "patient",
      header: "Patient",
      cell: (row) => (
        <div className="flex flex-col gap-1">
          <span className="font-semibold text-navy-900">{row.name}</span>
          <span className="text-xs text-navy-500">
            {row.appointments.length} appointment
            {row.appointments.length === 1 ? "" : "s"} today
          </span>
          {row.appointments.some((a) => a.demoData) && <DemoBadge className="self-start" />}
        </div>
      ),
    },
    {
      key: "date",
      header: "Date",
      cell: (row) => (
        <div className="flex flex-col gap-0.5">
          {row.appointments.map((appointment) => (
            <span key={appointment.id}>
              {formatDate(appointment.start)}, {formatTime(appointment.start)}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: "specialty",
      header: "Specialty",
      cell: (row) => unique(row.appointments.map((a) => a.specialty)).join(", "),
    },
    {
      key: "consultationType",
      header: "Consultation type",
      cell: (row) =>
        unique(row.appointments.map((a) => CONSULTATION_LABELS[a.consultationType])).join(", "),
    },
    {
      key: "shared",
      header: "Clinical access",
      cell: () => (
        <Badge tone="neutral">
          <ShieldAlert className="h-3 w-3" aria-hidden="true" />
          Consent-gated
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      cell: (row) => (
        <Button size="sm" variant="outline" onClick={() => void openPatientDetails(row)}>
          View records
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Patients"
        description="The patients behind your appointments today, limited to the appointment details shared with you."
      />

      <Alert tone="warning" title="No clinical records are shared with you in this build">
        <p>
          This page shows appointment-level information only. No clinical reports, assessment
          results, symptoms or lab values are shared with any doctor, because sharing requires an
          explicit patient consent (<code className="rounded bg-amber-100 px-1 py-0.5 text-xs font-semibold">SHARING_WITH_PROVIDER</code>),
          and that consent has not been granted for any doctor in the demonstration data.
        </p>
        <p className="mt-2">
          Nothing beyond a patient name, appointment date, specialty and consultation type is
          available here. When a patient does grant sharing consent, their shared records will
          appear in this workspace.
        </p>
      </Alert>

      <DataState
        loading={loading}
        error={error}
        data={patients}
        onRetry={load}
        emptyTitle="No patients shared with you today"
        emptyDescription="This list is built from your appointments for today. When appointments exist, the patients concerned appear here with appointment details only — never clinical records."
        emptyIcon={<Users className="h-6 w-6" aria-hidden="true" />}
        loadingFallback={<SkeletonList count={3} />}
      >
        {(rows) => (
          <div className="space-y-4">
            <p className="text-sm text-navy-600" role="status" aria-live="polite">
              {rows.length} patient{rows.length === 1 ? "" : "s"} from your appointments today.
            </p>
            <Table
              caption="Patients with appointments today and what is shared with you"
              columns={columns}
              rows={rows}
              rowKey={(row) => row.key}
            />
          </div>
        )}
      </DataState>

      {selectedPatient && (
        <Dialog
          open
          onClose={() => setSelectedPatient(null)}
          title={`Patient Record: ${selectedPatient.name}`}
          description={`${selectedPatient.appointments.length} appointment(s) scheduled on your roster`}
          footer={
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setSelectedPatient(null)}>
                Close
              </Button>
            </div>
          }
        >
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-navy-900">Consultation History</h3>
              <ul className="mt-2 divide-y divide-navy-100 rounded-xl border border-navy-100">
                {selectedPatient.appointments.map((apt) => (
                  <li key={apt.id} className="p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-navy-900">{apt.reference}</span>
                      <Badge tone={apt.status === "CONFIRMED" ? "brand" : apt.status === "COMPLETED" ? "neutral" : "amber"}>
                        {apt.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-navy-500">
                      {formatDateTime(apt.start)} · {apt.specialty} · {CONSULTATION_LABELS[apt.consultationType]}
                    </p>
                    {apt.notes && (
                      <p className="mt-2 text-xs bg-navy-50 rounded p-2 text-navy-700">
                        <strong>Notes:</strong> {apt.notes}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-navy-900 flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-brand-600" aria-hidden="true" />
                Shared Clinical Reports & Documents
              </h3>
              {loadingReports ? (
                <div className="mt-2">
                  <SkeletonList count={2} />
                </div>
              ) : patientReports.length > 0 ? (
                <ul className="mt-2 space-y-3">
                  {patientReports.map((rep) => (
                    <li key={rep.id} className="rounded-xl border border-brand-200 bg-brand-50/40 p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-navy-900">{rep.title}</span>
                        <Badge tone="brand">Shared by patient</Badge>
                      </div>
                      <p className="text-xs text-navy-500 mt-0.5">{rep.fileName} · Uploaded {formatDate(rep.uploadedAt)}</p>
                      {rep.aiSummary && (
                        <p className="mt-2 text-xs text-navy-700 bg-white/80 p-2 rounded border border-navy-100">
                          {rep.aiSummary}
                        </p>
                      )}
                      {rep.extraction?.values && rep.extraction.values.length > 0 && (
                        <div className="mt-2">
                          <p className="text-xs font-semibold text-navy-600">Extracted Lab Values:</p>
                          <ul className="mt-1 space-y-1">
                            {rep.extraction.values.map((v) => (
                              <li key={v.id} className="text-xs flex justify-between text-navy-700">
                                <span>{v.name}:</span>
                                <span className="font-mono font-medium">{v.value} {v.unit} ({v.referenceRange || "Normal"})</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-2 rounded-xl border border-navy-200 bg-navy-50 p-4 text-xs text-navy-700">
                  <div className="flex items-start gap-2">
                    <Lock className="h-4 w-4 shrink-0 text-navy-500 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-navy-900">No clinical records shared</p>
                      <p className="mt-1 leading-relaxed">
                        Patient has not granted provider-sharing consent for clinical reports or diagnostic records.
                        Under healthcare privacy regulations, medical documents remain confidential to the patient unless explicitly shared.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
