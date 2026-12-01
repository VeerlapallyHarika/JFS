import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Building2, Search } from "lucide-react";
import {
  BookingMethodBadge,
  Button,
  DemoBadge,
  FormField,
  Input,
  Pagination,
  Table,
  VerificationBadge,
  type Column,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DataState } from "@/components/common/DataState";
import { hospitalService } from "@/services";
import type { Hospital, Paginated } from "@/types";
import { formatDate } from "@/lib/format";

const PAGE_SIZE = 10;

const TYPE_LABELS: Record<Hospital["hospitalType"], string> = {
  MULTI_SPECIALITY: "Multi-speciality",
  SINGLE_SPECIALITY: "Single speciality",
  CLINIC: "Clinic",
  GOVERNMENT: "Government",
};

export function PlatformDirectoryPage() {
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<Paginated<Hospital> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    hospitalService
      .searchHospitals({ query, page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (!cancelled) setData(result);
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
  }, [query, page]);

  useEffect(() => load(), [load]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(searchInput.trim());
    setPage(1);
  }

  function clearSearch() {
    setSearchInput("");
    setQuery("");
    setPage(1);
  }

  const columns: Column<Hospital>[] = [
    {
      key: "name",
      header: "Name",
      cell: (hospital) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-navy-900">{hospital.name}</span>
          {hospital.demoData && <DemoBadge />}
        </div>
      ),
    },
    { key: "locality", header: "Locality", cell: (hospital) => hospital.locality },
    {
      key: "type",
      header: "Type",
      cell: (hospital) => TYPE_LABELS[hospital.hospitalType],
      secondary: true,
    },
    {
      key: "verification",
      header: "Verification",
      cell: (hospital) => <VerificationBadge status={hospital.verificationStatus} />,
    },
    {
      key: "booking",
      header: "Booking",
      cell: (hospital) => <BookingMethodBadge method={hospital.bookingMethod} />,
      secondary: true,
    },
    {
      key: "lastVerified",
      header: "Last verified",
      cell: (hospital) => formatDate(hospital.lastVerifiedAt),
      secondary: true,
    },
    {
      key: "actions",
      header: "Action",
      cell: () => (
        <Link to="/admin/platform/verification">
          <Button size="sm" variant="outline">
            Review
          </Button>
        </Link>
      ),
      className: "text-right",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Hospital directory"
        description="Search every listing in the directory and check its verification, booking method and demonstration labels."
      />

      <form
        role="search"
        onSubmit={submitSearch}
        className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <FormField label="Search directory" htmlFor="directory-search">
            <Input
              id="directory-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by hospital name, locality or specialty…"
              iconLeft={<Search className="h-4 w-4" aria-hidden="true" />}
            />
          </FormField>
        </div>
        <Button type="submit">Search</Button>
        {query && (
          <Button type="button" variant="ghost" onClick={clearSearch}>
            Clear
          </Button>
        )}
      </form>

      <DataState
        loading={loading}
        error={error}
        data={data}
        onRetry={load}
        isEmpty={(result) => result.items.length === 0}
        emptyTitle="No directory records match"
        emptyDescription={
          query
            ? `Nothing in the directory matches “${query}”. Try a different name or locality.`
            : "The directory is empty. Listings will appear here once they are added."
        }
        emptyIcon={<Building2 className="h-6 w-6" aria-hidden="true" />}
        emptyAction={
          query ? (
            <Button variant="outline" onClick={clearSearch}>
              Clear search
            </Button>
          ) : undefined
        }
      >
        {(result) => (
          <div>
            <p className="mb-3 text-sm text-navy-600" role="status" aria-live="polite">
              {result.total} listing{result.total === 1 ? "" : "s"}
              {query ? ` matching “${query}”` : " in the directory"}
            </p>

            <Table
              caption="Hospital directory listings with verification and booking details"
              columns={columns}
              rows={result.items}
              rowKey={(hospital) => hospital.id}
            />

            <Pagination
              className="mt-6"
              page={result.page}
              totalPages={result.totalPages}
              total={result.total}
              onPageChange={setPage}
            />
          </div>
        )}
      </DataState>
    </div>
  );
}
