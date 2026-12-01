import { http } from "./http";
import { IS_MOCK } from "@/config/env";
import type {
  Doctor,
  Hospital,
  PlatformUserRow,
  ProviderIntegration,
  SystemHealth,
  Role,
} from "@/types";
import { db, delay } from "./mock/db";

/**
 * Platform administration service.
 *
 * Authorisation note: platform administrators manage directory integrity,
 * integrations, demo labelling and roles. Access to clinical content is NOT
 * provided through this service and must be denied server-side as well.
 *
 * Integration targets: `/api/v1/admin/*` on Spring Boot.
 */

export async function getSystemHealth(): Promise<SystemHealth> {
  if (IS_MOCK) {
    await delay(320);
    return {
      ...db.systemHealth,
      checkedAt: new Date().toISOString(),
    };
  }
  return http.get<SystemHealth>("/admin/system-health");
}

export async function getProviderIntegrations(): Promise<ProviderIntegration[]> {
  if (IS_MOCK) {
    await delay(340);
    return db.integrations.map((i) => ({ ...i }));
  }
  return http.get<ProviderIntegration[]>("/admin/integrations");
}

export async function getPlatformUsers(): Promise<PlatformUserRow[]> {
  if (IS_MOCK) {
    await delay(340);
    return db.users.map((u) => {
      const { password: _ignored, ...safe } = u as typeof u & { password?: string };
      const hospital = safe.hospitalId
        ? db.hospitals.find((h) => h.id === safe.hospitalId)?.name
        : undefined;
      return {
        id: safe.id,
        fullName: safe.fullName,
        email: safe.email,
        role: safe.role,
        status: "ACTIVE" as const,
        createdAt: safe.createdAt,
        hospitalName: hospital,
      };
    });
  }
  return http.get<PlatformUserRow[]>("/admin/users");
}

export async function setUserRole(userId: string, role: Role): Promise<PlatformUserRow> {
  if (IS_MOCK) {
    await delay(420);
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new Error("We could not find that user.");
    user.role = role;
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      status: "ACTIVE",
      createdAt: user.createdAt,
    };
  }
  return http.patch<PlatformUserRow>(`/admin/users/${encodeURIComponent(userId)}/role`, { role });
}

export async function setHospitalVerification(
  hospitalId: string,
  verificationStatus: Hospital["verificationStatus"],
): Promise<Hospital> {
  if (IS_MOCK) {
    await delay(420);
    const hospital = db.hospitals.find((h) => h.id === hospitalId);
    if (!hospital) throw new Error("We could not find that hospital.");
    hospital.verificationStatus = verificationStatus;
    hospital.lastVerifiedAt = new Date().toISOString();
    return { ...hospital };
  }
  return http.patch<Hospital>(
    `/admin/hospitals/${encodeURIComponent(hospitalId)}/verification`,
    { verificationStatus },
  );
}

export async function setHospitalDemoLabel(
  hospitalId: string,
  demoData: boolean,
): Promise<Hospital> {
  if (IS_MOCK) {
    await delay(380);
    const hospital = db.hospitals.find((h) => h.id === hospitalId);
    if (!hospital) throw new Error("We could not find that hospital.");
    hospital.demoData = demoData;
    hospital.verificationStatus = demoData ? "DEMONSTRATION_RECORD" : "UNVERIFIED";
    return { ...hospital };
  }
  return http.patch<Hospital>(`/admin/hospitals/${encodeURIComponent(hospitalId)}/demo-label`, {
    demoData,
  });
}

/** Hospital-admin scope: bookings for one facility. */
export async function getHospitalDoctors(hospitalId: string): Promise<Doctor[]> {
  if (IS_MOCK) {
    await delay(300);
    return db.doctors.filter((d) => d.hospitalId === hospitalId).map((d) => ({ ...d }));
  }
  return http.get<Doctor[]>(`/admin/hospitals/${encodeURIComponent(hospitalId)}/doctors`);
}
