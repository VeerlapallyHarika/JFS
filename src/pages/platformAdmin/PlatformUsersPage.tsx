import { useCallback, useEffect, useState } from "react";
import { ShieldAlert, Users as UsersIcon } from "lucide-react";
import { Alert, Badge, Select, Table, type Column } from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DataState } from "@/components/common/DataState";
import { platformService } from "@/services";
import type { PlatformUserRow, Role } from "@/types";
import { formatDate } from "@/lib/format";
import { useToast } from "@/context/ToastContext";

const ROLE_OPTIONS: Array<{ value: Role; label: string }> = [
  { value: "PATIENT", label: "Patient" },
  { value: "DOCTOR", label: "Doctor" },
  { value: "HOSPITAL_ADMIN", label: "Hospital admin" },
  { value: "PLATFORM_ADMIN", label: "Platform admin" },
];

const ROLE_LABEL: Record<Role, string> = {
  PATIENT: "Patient",
  DOCTOR: "Doctor",
  HOSPITAL_ADMIN: "Hospital admin",
  PLATFORM_ADMIN: "Platform admin",
};

const STATUS_STYLES: Record<PlatformUserRow["status"], { tone: "brand" | "amber" | "red"; label: string }> = {
  ACTIVE: { tone: "brand", label: "Active" },
  PENDING: { tone: "amber", label: "Pending" },
  SUSPENDED: { tone: "red", label: "Suspended" },
};

export function PlatformUsersPage() {
  const toast = useToast();

  const [users, setUsers] = useState<PlatformUserRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    platformService
      .getPlatformUsers()
      .then((result) => {
        if (!cancelled) setUsers(result);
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

  async function changeRole(user: PlatformUserRow, role: Role) {
    if (role === user.role) return;

    setSavingId(user.id);
    try {
      const updated = await platformService.setUserRole(user.id, role);
      setUsers((current) =>
        current ? current.map((u) => (u.id === updated.id ? { ...u, role: updated.role } : u)) : current,
      );
      toast.success(
        "Role updated",
        `${user.fullName} is now ${ROLE_LABEL[role]}. The change has been recorded in the security audit trail.`,
      );
    } catch (err) {
      toast.error(
        "We could not change that role",
        `${err instanceof Error ? err.message : "Something went wrong."} The previous role has been restored.`,
      );
      // Revert the selection by reloading the authoritative list.
      load();
    } finally {
      setSavingId(null);
    }
  }

  const columns: Column<PlatformUserRow>[] = [
    {
      key: "fullName",
      header: "Name",
      cell: (user) => <span className="font-semibold text-navy-900">{user.fullName}</span>,
    },
    {
      key: "email",
      header: "Email",
      cell: (user) => <span className="break-all text-navy-600">{user.email}</span>,
      secondary: true,
    },
    {
      key: "role",
      header: "Role",
      cell: (user) => (
        <div className="min-w-[11rem]">
          <label htmlFor={`role-${user.id}`} className="sr-only">
            Role for {user.fullName}
          </label>
          <Select
            id={`role-${user.id}`}
            value={user.role}
            disabled={savingId !== null}
            onChange={(event) => changeRole(user, event.target.value as Role)}
          >
            {ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (user) => {
        const style = STATUS_STYLES[user.status];
        return <Badge tone={style.tone}>{style.label}</Badge>;
      },
    },
    {
      key: "createdAt",
      header: "Created",
      cell: (user) => formatDate(user.createdAt),
      secondary: true,
    },
    {
      key: "hospital",
      header: "Hospital",
      cell: (user) =>
        user.hospitalName ? (
          <span className="text-navy-600">{user.hospitalName}</span>
        ) : (
          <span className="text-navy-400">—</span>
        ),
      secondary: true,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Users and roles"
        description="Manage account roles across the platform. Patients, doctors and hospital admins each see a different workspace."
      />

      <Alert tone="warning" title="Role changes are audited" className="mb-6">
        <p>
          Every role change is recorded in the security audit trail with your administrator account,
          the affected user and the new role. Granting <strong>Platform admin</strong> gives a user
          full access to this workspace, so only assign it to trusted operators.
        </p>
      </Alert>

      <DataState
        loading={loading}
        error={error}
        data={users}
        onRetry={load}
        emptyTitle="No users registered"
        emptyDescription="Registered accounts will appear here once people sign up for the platform."
        emptyIcon={<UsersIcon className="h-6 w-6" aria-hidden="true" />}
        skeletonCount={5}
      >
        {(items) => (
          <>
            <p className="mb-3 flex items-center gap-2 text-sm text-navy-600" role="status" aria-live="polite">
              <ShieldAlert className="h-4 w-4 text-navy-400" aria-hidden="true" />
              {savingId ? "Saving role change…" : `${items.length} account${items.length === 1 ? "" : "s"}`}
            </p>

            <Table
              caption="Platform user accounts with roles, status and hospital affiliation"
              columns={columns}
              rows={items}
              rowKey={(user) => user.id}
            />
          </>
        )}
      </DataState>
    </div>
  );
}
