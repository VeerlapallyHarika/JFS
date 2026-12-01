import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarPlus,
  ExternalLink,
  Globe,
  MapPin,
  Navigation,
  Phone,
} from "lucide-react";
import {
  Badge,
  BookingMethodBadge,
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
import { hospitalService, doctorService } from "@/services";
import type { Doctor, Hospital } from "@/types";
import { formatDate } from "@/lib/format";
import { MAPS_PROVIDER } from "@/config/env";

export function HospitalDetailPage() {
  const { hospitalId = "" } = useParams();
  const [hospital, setHospital] = useState<Hospital | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      hospitalService.getHospital(hospitalId),
      doctorService.getDoctorsForHospital(hospitalId),
    ])
      .then(([hospitalData, doctorData]) => {
        if (cancelled) return;
        setHospital(hospitalData);
        setDoctors(doctorData);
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

  if (loading) {
    return (
      <div className="container-page py-10">
        <SkeletonList count={4} />
      </div>
    );
  }

  if (error || !hospital) {
    return (
      <div className="container-page py-10">
        <ErrorState
          title="We could not load this hospital"
          description={
            error instanceof Error ? error.message : "The hospital could not be found."
          }
          onRetry={load}
        />
      </div>
    );
  }

  const directionsUrl =
    hospital.latitude != null && hospital.longitude != null
      ? `https://www.google.com/maps/dir/?api=1&destination=${hospital.latitude},${hospital.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${hospital.name}, ${hospital.addressLine}, ${hospital.locality}, ${hospital.city}`,
        )}`;

  const showPhone = hospital.phone && hospital.verificationStatus !== "DEMONSTRATION_RECORD";
  const showWebsite = hospital.website && hospital.verificationStatus !== "DEMONSTRATION_RECORD";

  return (
    <div className="container-page py-8">
      <Link
        to="/hospitals"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to hospital search
      </Link>

      <div className="mb-5">
        <DemoNotice>
          This hospital record is sample content used to demonstrate the interface. It does not
          correspond to a real facility, and no contact details here should be dialled.
        </DemoNotice>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          {/* Header */}
          <Card className="p-6">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
                {hospital.name}
              </h1>
              <VerificationBadge status={hospital.verificationStatus} />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-navy-600">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-navy-400" aria-hidden="true" />
                {hospital.locality}, {hospital.city}
              </span>
              <BookingMethodBadge method={hospital.bookingMethod} />
              <IntegrationBadge status={hospital.providerIntegrationStatus} />
            </div>

            {hospital.description && (
              <p className="mt-4 leading-relaxed text-navy-700">{hospital.description}</p>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <Link to={`/patient/appointments/book?hospitalId=${hospital.id}`}>
                <Button iconLeft={<CalendarPlus className="h-4 w-4" aria-hidden="true" />}>
                  Book an appointment
                </Button>
              </Link>
              <a href={directionsUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" iconLeft={<Navigation className="h-4 w-4" aria-hidden="true" />}>
                  Get directions
                </Button>
              </a>
              {hospital.externalBookingUrl && (
                <a href={hospital.externalBookingUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" iconLeft={<ExternalLink className="h-4 w-4" aria-hidden="true" />}>
                    Official booking site
                  </Button>
                </a>
              )}
            </div>

            {hospital.providerIntegrationStatus === "DEMONSTRATION" && (
              <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                Booking on this record runs through a demonstration integration. No real provider
                is connected, and no slot shown here is real availability.
              </p>
            )}
          </Card>

          {/* Specialties */}
          <Card>
            <CardHeader title="Specialties" />
            <CardBody>
              <ul className="flex flex-wrap gap-2">
                {hospital.specialties.map((specialty) => (
                  <li key={specialty}>
                    <Link to={`/doctors?specialty=${encodeURIComponent(specialty)}`}>
                      <Badge tone="brand">{specialty}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-navy-500">
                Selecting a specialty opens doctor discovery filtered to that specialty.
              </p>
            </CardBody>
          </Card>

          {/* Doctors */}
          <Card>
            <CardHeader
              title="Associated doctors"
              description="Only profiles with a recorded association to this facility are shown."
            />
            <CardBody>
              {doctors.length === 0 ? (
                <p className="text-sm text-navy-600">
                  No doctor profiles are currently linked to this facility in the directory.
                </p>
              ) : (
                <ul className="divide-y divide-navy-100">
                  {doctors.map((doctor) => (
                    <li key={doctor.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <Link
                          to={`/doctors/${doctor.id}`}
                          className="text-sm font-semibold text-navy-900 hover:text-brand-700"
                        >
                          {doctor.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-navy-500">
                          {doctor.specialty}
                          {doctor.qualificationVerified
                            ? ` · ${doctor.qualifications}`
                            : " · Qualifications not yet verified"}
                        </p>
                      </div>
                      <VerificationBadge status={doctor.verificationStatus} />
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          {/* Facilities */}
          {hospital.facilities.length > 0 && (
            <Card>
              <CardHeader title="Facilities" />
              <CardBody>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {hospital.facilities.map((facility) => (
                    <li key={facility} className="flex items-center gap-2 text-sm text-navy-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-500" aria-hidden="true" />
                      {facility}
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-6">
          <Card>
            <CardHeader title="Contact and location" />
            <CardBody className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Address</p>
                <p className="mt-1.5 text-sm leading-relaxed text-navy-800">
                  {hospital.addressLine}
                  <br />
                  {hospital.locality}, {hospital.city}
                  <br />
                  {hospital.state} {hospital.pincode}
                </p>
              </div>

              {hospital.latitude != null && hospital.longitude != null && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Coordinates</p>
                  <p className="mt-1.5 font-mono text-sm text-navy-800">
                    {hospital.latitude.toFixed(4)}, {hospital.longitude.toFixed(4)}
                  </p>
                  <p className="mt-1 text-xs text-navy-500">
                    {MAPS_PROVIDER
                      ? `From ${MAPS_PROVIDER}`
                      : "Stored with the directory record; no maps provider connected."}
                  </p>
                </div>
              )}

              {showPhone && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Phone</p>
                  <a
                    href={`tel:${hospital.phone}`}
                    className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-navy-800 hover:text-brand-700"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    {hospital.phone}
                  </a>
                  <p className="mt-1 text-xs text-navy-500">Shown because it has been verified.</p>
                </div>
              )}

              {showWebsite && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Website</p>
                  <a
                    href={hospital.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-navy-800 hover:text-brand-700"
                  >
                    <Globe className="h-4 w-4" aria-hidden="true" />
                    {hospital.website?.replace(/^https?:\/\//, "")}
                  </a>
                </div>
              )}

              <a href={directionsUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" fullWidth iconLeft={<Navigation className="h-4 w-4" aria-hidden="true" />}>
                  Open in maps
                </Button>
              </a>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Data provenance" />
            <CardBody className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Source</p>
                <p className="mt-1 text-navy-800">{hospital.dataSource}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                  Verification status
                </p>
                <p className="mt-1 text-navy-800">
                  <VerificationBadge status={hospital.verificationStatus} />
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                  Last verified
                </p>
                <p className="mt-1 text-navy-800">{formatDate(hospital.lastVerifiedAt)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                  Booking method
                </p>
                <p className="mt-1">
                  <BookingMethodBadge method={hospital.bookingMethod} />
                </p>
              </div>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
