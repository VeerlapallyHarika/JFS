import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ExternalLink, MapPin, Search, SlidersHorizontal, Stethoscope, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  Pagination,
  Select,
  SkeletonList,
  VerificationBadge,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DemoNotice } from "@/components/common/Notices";
import { doctorService, DOCTOR_SPECIALTIES, HYDERABAD_LOCALITIES } from "@/services";
import type { Doctor, DoctorSearchParams } from "@/types";
import { formatDate } from "@/lib/format";

const CONSULTATION_OPTIONS = [
  { value: "", label: "Any consultation type" },
  { value: "IN_PERSON", label: "In person" },
  { value: "VIDEO", label: "Video consultation" },
];

export function DoctorSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const params: DoctorSearchParams = useMemo(
    () => ({
      query: searchParams.get("q") ?? "",
      specialty: searchParams.get("specialty") ?? "",
      locality: searchParams.get("locality") ?? "",
      consultationType: (searchParams.get("consultation") ?? "") as DoctorSearchParams["consultationType"],
      page: Number(searchParams.get("page") ?? 1),
      pageSize: 9,
    }),
    [searchParams],
  );

  const [doctors, setDoctors] = useState<Doctor[] | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(params.page ?? 1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [searchInput, setSearchInput] = useState(params.query ?? "");

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    doctorService
      .searchDoctors(params)
      .then((result) => {
        if (cancelled) return;
        setDoctors(result.items);
        setTotal(result.total);
        setTotalPages(result.totalPages);
        setPage(result.page);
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
  }, [params]);

  useEffect(() => load(), [load]);

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setSearchParams(next);
  }

  function clearFilters() {
    setSearchParams(new URLSearchParams());
    setSearchInput("");
  }

  const activeFilterCount = [params.specialty, params.locality, params.consultationType].filter(Boolean).length;

  const filterPanel = (
    <div className="space-y-5">
      <FormField label="Specialty" htmlFor="filter-specialty">
        <Select
          id="filter-specialty"
          value={params.specialty ?? ""}
          onChange={(event) => updateParam("specialty", event.target.value)}
          placeholder="Any specialty"
        >
          {DOCTOR_SPECIALTIES.map((specialty) => (
            <option key={specialty} value={specialty}>
              {specialty}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label="Locality" htmlFor="filter-locality">
        <Select
          id="filter-locality"
          value={params.locality ?? ""}
          onChange={(event) => updateParam("locality", event.target.value)}
          placeholder="Any locality"
        >
          {HYDERABAD_LOCALITIES.map((locality) => (
            <option key={locality} value={locality}>
              {locality}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label="Consultation type" htmlFor="filter-consultation">
        <Select
          id="filter-consultation"
          value={params.consultationType ?? ""}
          onChange={(event) => updateParam("consultation", event.target.value)}
        >
          {CONSULTATION_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </FormField>

      {activeFilterCount > 0 && (
        <Button variant="ghost" size="sm" onClick={clearFilters} iconLeft={<X className="h-4 w-4" aria-hidden="true" />}>
          Clear all filters
        </Button>
      )}
    </div>
  );

  return (
    <div className="container-page py-10">
      <PageHeader
        title="Find doctors in Hyderabad"
        description="Search doctors by specialty, locality or hospital. Qualifications are shown only when they have been verified against a source."
      />

      <div className="mb-6">
        <DemoNotice>
          Doctor profiles in this build are demonstration records. They do not correspond to real
          practitioners, and no slot shown anywhere on this site is real availability.
        </DemoNotice>
      </div>

      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          updateParam("q", searchInput.trim());
        }}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <div className="flex-1">
          <label htmlFor="doctor-search" className="sr-only">
            Search doctors by name, specialty, hospital or locality
          </label>
          <Input
            id="doctor-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by doctor name, specialty, hospital or locality…"
            iconLeft={<Search className="h-4 w-4" aria-hidden="true" />}
          />
        </div>
        <Button type="submit">Search</Button>
        <Button
          type="button"
          variant="outline"
          className="lg:hidden"
          onClick={() => setMobileFiltersOpen((open) => !open)}
          iconLeft={<SlidersHorizontal className="h-4 w-4" aria-hidden="true" />}
        >
          Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
        </Button>
      </form>

      <div className="mt-6 grid gap-6 lg:grid-cols-[16rem_1fr]">
        <aside className="hidden lg:block">
          <Card className="p-5">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-navy-500">Filters</h2>
            {filterPanel}
          </Card>
        </aside>

        {mobileFiltersOpen && (
          <Card className="p-5 lg:hidden">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-navy-500">Filters</h2>
            {filterPanel}
          </Card>
        )}

        <div>
          <p className="mb-4 text-sm text-navy-600" role="status" aria-live="polite">
            {loading ? "Searching…" : error ? "" : `${total} doctor${total === 1 ? "" : "s"} found`}
          </p>

          {loading && <SkeletonList count={4} />}

          {!loading && !!error && (
            <ErrorState
              title="We could not search doctors"
              description={error instanceof Error ? error.message : "Something went wrong."}
              onRetry={load}
            />
          )}

          {!loading && !error && doctors && doctors.length === 0 && (
            <EmptyState
              icon={<Stethoscope className="h-6 w-6" aria-hidden="true" />}
              title="No doctors match your search"
              description="Try a different specialty, remove the locality filter, or search for a specific hospital."
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          )}

          {!loading && !error && doctors && doctors.length > 0 && (
            <>
              <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {doctors.map((doctor) => (
                  <li key={doctor.id}>
                    <Card className="card-hover flex h-full flex-col p-5">
                      <div className="flex items-start gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-azure-600 text-sm font-bold text-white">
                          {doctor.name
                            .replace(/^\s*Dr\.\s*/i, "")
                            .split(" ")
                            .map((part) => part[0])
                            .slice(0, 2)
                            .join("")
                            .toUpperCase()}
                        </span>
                        <div className="min-w-0 flex-1">
                          <Link to={`/doctors/${doctor.id}`} className="hover:text-brand-700">
                            <h2 className="truncate text-base font-semibold text-navy-900">{doctor.name}</h2>
                          </Link>
                          <p className="mt-0.5 text-sm text-brand-700">{doctor.specialty}</p>
                        </div>
                      </div>

                      <dl className="mt-4 space-y-2 text-sm">
                        <div className="flex items-start gap-2">
                          <dt className="sr-only">Qualifications</dt>
                          <dd className="text-navy-600">
                            {doctor.qualificationVerified ? (
                              doctor.qualifications
                            ) : (
                              <span className="text-navy-500">Qualifications not yet verified</span>
                            )}
                          </dd>
                        </div>
                        <div className="flex items-start gap-2">
                          <dt className="sr-only">Hospital</dt>
                          <dd className="flex items-start gap-1.5 text-navy-600">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" aria-hidden="true" />
                            <span>
                              {doctor.hospitalName}
                              <br />
                              <span className="text-xs text-navy-500">{doctor.locality}</span>
                            </span>
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {doctor.consultationTypes.map((type) => (
                          <Badge key={type} tone="azure">
                            {type === "IN_PERSON" ? "In person" : "Video"}
                          </Badge>
                        ))}
                      </div>

                      <div className="mt-auto pt-4">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <VerificationBadge status={doctor.verificationStatus} />
                          <span className="text-xs text-navy-500">
                            Verified {formatDate(doctor.lastVerifiedAt)}
                          </span>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Link to={`/doctors/${doctor.id}`}>
                            <Button size="sm" fullWidth>
                              View profile
                            </Button>
                          </Link>
                          {doctor.externalBookingUrl && (
                            <a href={doctor.externalBookingUrl} target="_blank" rel="noopener noreferrer">
                              <Button size="sm" variant="outline" fullWidth iconLeft={<ExternalLink className="h-4 w-4" aria-hidden="true" />}>
                                Book on official site
                              </Button>
                            </a>
                          )}
                        </div>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>

              <Pagination
                className="mt-6"
                page={page}
                totalPages={totalPages}
                total={total}
                onPageChange={(next) => updateParam("page", String(next))}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
