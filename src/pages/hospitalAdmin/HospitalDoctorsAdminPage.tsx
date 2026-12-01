import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Stethoscope, TriangleAlert } from "lucide-react";
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  DemoBadge,
  Table,
  VerificationBadge,
  SkeletonList,
  type Column,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DataState } from "@/components/common/DataState";
import { doctorService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import type { Doctor } from "@/types";
import { formatDate } from "@/lib/format";

const FALLBACK_HOSPITAL_ID = "hosp-demo-001";

const CONSULTATION_LABELS: Record<Doctor["consultationTypes"][number], string> = {
  IN_PERSON: "In person",
  VIDEO: "Video",
};

const COLUMNS: Array<Column<Doctor>> = [
  {
    key: "name",
    header: "Name",
    cell: (doctor) => (
      <div className="flex flex-col gap-1">
        <Link
          to={`/doctors/${doctor.id}`}
          className="font-semibold text-navy-900 hover:text-brand-700"
        >
          {doctor.name}
        </Link>
        {doctor.demoData && <DemoBadge className="self-start" />}
      </div>
    ),
  },
  {
    key: "specialty",
    header: "Specialty",
    cell: (doctor) => doctor.specialty,
  },
  {
    key: "qualifications",
    header: "Qualifications",
    cell: (doctor) => (
      <div className="space-y-1">
        <p>{doctor.qualifications || "Not supplied"}</p>
        {!doctor.qualificationVerified && (
          <p className="flex items-center gap-1 text-xs font-medium text-amber-700">
            <TriangleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Not verified
          </p>
        )}
      </div>
    ),
  },
  {
    key: "consultationTypes",
    header: "Consultation types",
    cell: (doctor) => (
      <div className="flex flex-wrap justify-end gap-1.5 sm:justify-start">
        {doctor.consultationTypes.map((type) => (
          <Badge key={type} tone={type === "VIDEO" ? "azure" : "brand"}>
            {CONSULTATION_LABELS[type]}
          </Badge>
        ))}
      </div>
    ),
  },
  {
    key: "verification",
    header: "Verification",
    cell: (doctor) => <VerificationBadge status={doctor.verificationStatus} />,
  },
  {
    key: "lastVerified",
    header: "Last verified",
    secondary: true,
    cell: (doctor) => formatDate(doctor.lastVerifiedAt),
  },
];

export function HospitalDoctorsAdminPage() {
  const { user } = useAuth();
  const hospitalId = user?.hospitalId ?? FALLBACK_HOSPITAL_ID;

  const [doctors, setDoctors] = useState<Doctor[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    doctorService
      .getDoctorsForHospital(hospitalId)
      .then((found) => {
        if (!cancelled) setDoctors(found);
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

  return (
    <div>
      <PageHeader
        title="Doctors at this hospital"
        description="Providers currently listed on your hospital's roster in the platform directory."
      />

      <Card>
        <CardHeader
          title="Provider roster"
          description="Qualification verification is controlled by the platform directory team."
          icon={<Stethoscope className="h-5 w-5" aria-hidden="true" />}
        />
        <CardBody>
          <DataState
            loading={loading}
            error={error}
            data={doctors}
            onRetry={load}
            emptyTitle="No doctors listed yet"
            emptyDescription="Once providers are added to this hospital's roster through the platform workflow, they will appear here."
            loadingFallback={<SkeletonList count={5} />}
          >
            {(items) => (
              <div className="space-y-4">
                <p className="text-sm text-navy-600" role="status" aria-live="polite">
                  {items.length} doctor{items.length === 1 ? "" : "s"} listed
                </p>
                <Table
                  caption="Doctors at this hospital"
                  columns={COLUMNS}
                  rows={items}
                  rowKey={(doctor) => doctor.id}
                />
              </div>
            )}
          </DataState>
        </CardBody>
      </Card>
    </div>
  );
}
