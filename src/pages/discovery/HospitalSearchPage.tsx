import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Building2,
  ExternalLink,
  List,
  Map as MapIcon,
  MapPin,
  Phone,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  Badge,
  BookingMethodBadge,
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
import { hospitalService, HOSPITAL_SPECIALTIES, HYDERABAD_LOCALITIES } from "@/services";
import type { Hospital, HospitalSearchParams } from "@/types";
import { formatDistance, formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";

const HOSPITAL_TYPE_OPTIONS = [
  { value: "", label: "Any type" },
  { value: "MULTI_SPECIALITY", label: "Multi-speciality" },
  { value: "SINGLE_SPECIALITY", label: "Single speciality" },
  { value: "CLINIC", label: "Clinic" },
  { value: "GOVERNMENT", label: "Government" },
];

const BOOKING_OPTIONS = [
  { value: "", label: "Any booking method" },
  { value: "LIVE_INTEGRATION", label: "Live booking available" },
  { value: "EXTERNAL_OFFICIAL", label: "External official booking" },
  { value: "PHONE", label: "Booking by phone" },
  { value: "NONE", label: "No online booking" },
];

const DISTANCE_OPTIONS = [
  { value: "", label: "Any distance" },
  { value: "2", label: "Within 2 km" },
  { value: "5", label: "Within 5 km" },
  { value: "10", label: "Within 10 km" },
  { value: "20", label: "Within 20 km" },
];

export function HospitalSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [view, setView] = useState<"list" | "map">("list");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const params: HospitalSearchParams = useMemo(
    () => ({
      query: searchParams.get("q") ?? "",
      specialty: searchParams.get("specialty") ?? "",
      locality: searchParams.get("locality") ?? "",
      hospitalType: (searchParams.get("type") ?? "") as HospitalSearchParams["hospitalType"],
      bookingMethod: (searchParams.get("booking") ?? "") as HospitalSearchParams["bookingMethod"],
      maxDistanceKm: searchParams.get("distance") ? Number(searchParams.get("distance")) : undefined,
      page: Number(searchParams.get("page") ?? 1),
      pageSize: 6,
    }),
    [searchParams],
  );

  const [hospitals, setHospitals] = useState<Hospital[] | null>(null);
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

    hospitalService
      .searchHospitals(params)
      .then((result) => {
        if (cancelled) return;
        setHospitals(result.items);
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

  const activeFilterCount = [
    params.specialty,
    params.locality,
    params.hospitalType,
    params.bookingMethod,
    params.maxDistanceKm,
  ].filter(Boolean).length;

  const filterPanel = (
    <div className="space-y-5">
      <FormField label="Specialty" htmlFor="filter-specialty">
        <Select
          id="filter-specialty"
          value={params.specialty ?? ""}
          onChange={(event) => updateParam("specialty", event.target.value)}
          placeholder="Any specialty"
        >
          {HOSPITAL_SPECIALTIES.map((specialty) => (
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

      <FormField label="Hospital type" htmlFor="filter-type">
        <Select
          id="filter-type"
          value={params.hospitalType ?? ""}
          onChange={(event) => updateParam("type", event.target.value)}
        >
          {HOSPITAL_TYPE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label="Booking method" htmlFor="filter-booking">
        <Select
          id="filter-booking"
          value={params.bookingMethod ?? ""}
          onChange={(event) => updateParam("booking", event.target.value)}
        >
          {BOOKING_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label="Distance" htmlFor="filter-distance">
        <Select
          id="filter-distance"
          value={params.maxDistanceKm ? String(params.maxDistanceKm) : ""}
          onChange={(event) => updateParam("distance", event.target.value)}
        >
          {DISTANCE_OPTIONS.map((option) => (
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
        title="Find hospitals in Hyderabad"
        description="Search hospitals and clinics across Secunderabad, Begumpet, Ameerpet, Kukatpally, Gachibowli, Madhapur, Banjara Hills, Jubilee Hills and Hitech City."
      />

      <div className="mb-6">
        <DemoNotice />
      </div>

      {/* Search bar */}
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          updateParam("q", searchInput.trim());
        }}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <div className="flex-1">
          <label htmlFor="hospital-search" className="sr-only">
            Search hospitals by name, locality or specialty
          </label>
          <Input
            id="hospital-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by hospital name, locality or specialty…"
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
        {/* Filter sidebar */}
        <aside className="hidden lg:block">
          <Card className="p-5">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-navy-500">
              Filters
            </h2>
            {filterPanel}
          </Card>
        </aside>

        {mobileFiltersOpen && (
          <Card className="p-5 lg:hidden">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-navy-500">
              Filters
            </h2>
            {filterPanel}
          </Card>
        )}

        {/* Results */}
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-navy-600" role="status" aria-live="polite">
              {loading
                ? "Searching…"
                : error
                  ? ""
                  : `${total} hospital${total === 1 ? "" : "s"} found`}
            </p>

            <div
              className="inline-flex rounded-xl border border-navy-200 bg-white p-1"
              role="group"
              aria-label="Result view"
            >
              <button
                type="button"
                onClick={() => setView("list")}
                aria-pressed={view === "list"}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors",
                  view === "list" ? "bg-navy-900 text-white" : "text-navy-600 hover:bg-navy-50",
                )}
              >
                <List className="h-4 w-4" aria-hidden="true" />
                List
              </button>
              <button
                type="button"
                onClick={() => setView("map")}
                aria-pressed={view === "map"}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors",
                  view === "map" ? "bg-navy-900 text-white" : "text-navy-600 hover:bg-navy-50",
                )}
              >
                <MapIcon className="h-4 w-4" aria-hidden="true" />
                Map
              </button>
            </div>
          </div>

          {loading && <SkeletonList count={4} />}

          {!loading && !!error && (
            <ErrorState
              title="We could not search hospitals"
              description={
                error instanceof Error
                  ? error.message
                  : "Something went wrong while searching. Please try again."
              }
              onRetry={load}
            />
          )}

          {!loading && !error && hospitals && hospitals.length === 0 && (
            <EmptyState
              title="No hospitals match your search"
              description="Try removing a filter, widening the distance, or searching for a different locality."
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          )}

          {!loading && !error && view === "map" && hospitals && hospitals.length > 0 && (
            <Card className="overflow-hidden">
              <div className="relative h-[420px] bg-surface-muted">
                <div className="absolute inset-0 grid-pattern opacity-70" aria-hidden="true" />
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                  <MapIcon className="h-10 w-10 text-navy-300" aria-hidden="true" />
                  <h3 className="mt-4 text-base font-semibold text-navy-900">
                    Map view needs a connected maps provider
                  </h3>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-navy-600">
                    A permitted maps or places API is required to render markers and distances
                    accurately. Until one is connected, use the list view — coordinates are stored
                    on each record and shown on the detail page.
                  </p>
                </div>
              </div>
              <ul className="divide-y divide-navy-100 border-t border-navy-100">
                {hospitals.map((hospital) => (
                  <li key={hospital.id} className="flex items-center justify-between gap-4 px-5 py-3">
                    <div className="min-w-0">
                      <Link
                        to={`/hospitals/${hospital.id}`}
                        className="truncate text-sm font-semibold text-navy-900 hover:text-brand-700"
                      >
                        {hospital.name}
                      </Link>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-navy-500">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {hospital.locality} · {formatDistance(hospital.distanceKm)}
                      </p>
                    </div>
                    <Link to={`/hospitals/${hospital.id}`}>
                      <Button size="sm" variant="outline">
                        View
                      </Button>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {!loading && !error && view === "list" && hospitals && hospitals.length > 0 && (
            <>
              <ul className="space-y-4">
                {hospitals.map((hospital) => (
                  <li key={hospital.id}>
                    <Card className="card-hover h-full p-5">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-lg font-semibold text-navy-900">
                              <Link to={`/hospitals/${hospital.id}`} className="hover:text-brand-700">
                                {hospital.name}
                              </Link>
                            </h2>
                            <VerificationBadge status={hospital.verificationStatus} />
                          </div>

                          <p className="mt-2 flex items-start gap-1.5 text-sm text-navy-600">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" aria-hidden="true" />
                            <span>
                              {hospital.addressLine}, {hospital.locality}, {hospital.city}{" "}
                              {hospital.pincode}
                            </span>
                          </p>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {hospital.specialties.slice(0, 5).map((specialty) => (
                              <span
                                key={specialty}
                                className="rounded-full border border-navy-200 bg-navy-50 px-2.5 py-0.5 text-xs font-medium text-navy-700"
                              >
                                {specialty}
                              </span>
                            ))}
                            {hospital.specialties.length > 5 && (
                              <span className="rounded-full border border-navy-200 bg-white px-2.5 py-0.5 text-xs font-medium text-navy-500">
                                +{hospital.specialties.length - 5} more
                              </span>
                            )}
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-navy-500">
                            <BookingMethodBadge method={hospital.bookingMethod} />
                            {hospital.phone && (
                              <span className="inline-flex items-center gap-1">
                                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                                {hospital.phone}
                              </span>
                            )}
                            <span>
                              Source: {hospital.dataSource} · Verified{" "}
                              {formatDate(hospital.lastVerifiedAt)}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                          <p className="text-sm font-semibold text-navy-900">
                            {formatDistance(hospital.distanceKm)}
                          </p>
                          <Link to={`/hospitals/${hospital.id}`}>
                            <Button size="sm">View details</Button>
                          </Link>
                          {hospital.externalBookingUrl && (
                            <Badge tone="azure" icon={<ExternalLink className="h-3 w-3" aria-hidden="true" />}>
                              Official booking site
                            </Badge>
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
