import { useCallback, useEffect, useState } from "react";
import {
  ExternalLink,
  Globe,
  Info,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import {
  Alert,
  Badge,
  BookingMethodBadge,
  Card,
  CardBody,
  CardHeader,
  DemoBadge,
  IntegrationBadge,
  SkeletonCard,
  VerificationBadge,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DataState } from "@/components/common/DataState";
import { hospitalService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import type { Hospital } from "@/types";
import { formatLongDate } from "@/lib/format";

const FALLBACK_HOSPITAL_ID = "hosp-demo-001";

const HOSPITAL_TYPE_LABELS: Record<Hospital["hospitalType"], string> = {
  MULTI_SPECIALITY: "Multi-speciality",
  SINGLE_SPECIALITY: "Single speciality",
  CLINIC: "Clinic",
  GOVERNMENT: "Government",
};

function DetailItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">{label}</dt>
      <dd className="mt-1 text-sm text-navy-800">{children}</dd>
    </div>
  );
}

export function HospitalProfileAdminPage() {
  const { user } = useAuth();
  const hospitalId = user?.hospitalId ?? FALLBACK_HOSPITAL_ID;

  const [hospital, setHospital] = useState<Hospital | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    hospitalService
      .getHospital(hospitalId)
      .then((found) => {
        if (!cancelled) setHospital(found);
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
        title="Hospital profile"
        description="The public directory profile for your hospital, exactly as the platform stores it."
      />

      <Alert tone="info" title="Editing happens through platform administration">
        In this build, profile fields are maintained by the platform administration workflow after
        verification against the official source. Changes requested here are not applied directly —
        contact platform support with any corrections.
      </Alert>

      <div className="mt-6">
        <DataState
          loading={loading}
          error={error}
          data={hospital}
          onRetry={load}
          emptyTitle="No hospital profile found"
          emptyDescription="No hospital profile is linked to your account yet."
          loadingFallback={<SkeletonCard lines={5} />}
        >
          {(profile) => (
            <div className="space-y-6">
              <Card>
                <CardHeader
                  title={profile.name}
                  description={`${HOSPITAL_TYPE_LABELS[profile.hospitalType]} · ${profile.locality}, ${profile.city}`}
                  icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
                />
                <CardBody>
                  <div className="flex flex-wrap items-center gap-2">
                    <VerificationBadge status={profile.verificationStatus} />
                    <BookingMethodBadge method={profile.bookingMethod} />
                    <IntegrationBadge status={profile.providerIntegrationStatus} />
                    {profile.demoData && <DemoBadge />}
                  </div>
                  {profile.description && (
                    <p className="mt-4 text-sm leading-relaxed text-navy-700">{profile.description}</p>
                  )}
                </CardBody>
              </Card>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader
                    title="Address & contact"
                    icon={<MapPin className="h-5 w-5" aria-hidden="true" />}
                  />
                  <CardBody>
                    <dl className="grid gap-4 sm:grid-cols-2">
                      <DetailItem label="Address">
                        {profile.addressLine}
                        <br />
                        {profile.locality}, {profile.city} {profile.pincode}
                        <br />
                        {profile.state}
                      </DetailItem>
                      <DetailItem label="Phone">
                        {profile.phone ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-navy-400" aria-hidden="true" />
                            {profile.phone}
                          </span>
                        ) : (
                          "Not listed"
                        )}
                      </DetailItem>
                      <DetailItem label="Website">
                        {profile.website ? (
                          <a
                            href={profile.website}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline"
                          >
                            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                            {profile.website}
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : (
                          "Not listed"
                        )}
                      </DetailItem>
                      <DetailItem label="External booking page">
                        {profile.externalBookingUrl ? (
                          <a
                            href={profile.externalBookingUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline"
                          >
                            Open official booking page
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : (
                          "Not listed"
                        )}
                      </DetailItem>
                    </dl>
                  </CardBody>
                </Card>

                <Card>
                  <CardHeader
                    title="Specialties & facilities"
                    icon={<Info className="h-5 w-5" aria-hidden="true" />}
                  />
                  <CardBody className="space-y-5">
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                        Specialties
                      </h4>
                      {profile.specialties.length === 0 ? (
                        <p className="mt-2 text-sm text-navy-600">No specialties listed yet.</p>
                      ) : (
                        <ul className="mt-2 flex flex-wrap gap-1.5">
                          {profile.specialties.map((specialty) => (
                            <li key={specialty}>
                              <Badge tone="brand">{specialty}</Badge>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                        Facilities
                      </h4>
                      {profile.facilities.length === 0 ? (
                        <p className="mt-2 text-sm text-navy-600">No facilities listed yet.</p>
                      ) : (
                        <ul className="mt-2 flex flex-wrap gap-1.5">
                          {profile.facilities.map((facility) => (
                            <li key={facility}>
                              <Badge>{facility}</Badge>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </CardBody>
                </Card>
              </div>

              <Card>
                <CardHeader
                  title="Data provenance"
                  description="Where this profile comes from and when it was last checked."
                />
                <CardBody>
                  <dl className="grid gap-4 sm:grid-cols-2">
                    <DetailItem label="Data source">{profile.dataSource}</DetailItem>
                    <DetailItem label="Last verified">
                      {formatLongDate(profile.lastVerifiedAt)}
                    </DetailItem>
                  </dl>
                  <p className="mt-4 text-sm leading-relaxed text-navy-600">
                    Verification status and dates are set by the platform directory team — they are
                    not editable from this screen.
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
