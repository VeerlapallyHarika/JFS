import { http } from "./http";
import { IS_MOCK } from "@/config/env";
import type { Doctor, DoctorSlot, DoctorSearchParams, Paginated } from "@/types";
import { db, delay } from "./mock/db";

/**
 * Doctor directory and slot service.
 *
 * Slots are ONLY returned when a connected provider reports them. For the
 * demonstration integration the generated slots are labelled
 * `source: "DEMONSTRATION"` so the UI can state plainly that they are not
 * real availability.
 */

export async function searchDoctors(
  params: DoctorSearchParams = {},
): Promise<Paginated<Doctor>> {
  if (IS_MOCK) {
    await delay(360);
    const pageSize = params.pageSize ?? 9;
    const filtered = db.doctors.filter((d) => {
      if (params.query) {
        const q = params.query.trim().toLowerCase();
        const haystack = `${d.name} ${d.specialty} ${d.hospitalName} ${d.locality}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (params.specialty && d.specialty !== params.specialty) return false;
      if (params.hospitalId && d.hospitalId !== params.hospitalId) return false;
      if (params.locality && d.locality !== params.locality) return false;
      if (params.consultationType && !d.consultationTypes.includes(params.consultationType)) {
        return false;
      }
      return true;
    });

    const page = Math.max(1, params.page ?? 1);
    const total = filtered.length;
    const start = (page - 1) * pageSize;

    return {
      items: filtered.slice(start, start + pageSize).map((d) => ({ ...d })),
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  return http.get<Paginated<Doctor>>("/doctors", { query: { ...params } });
}

export async function getDoctor(id: string): Promise<Doctor> {
  if (IS_MOCK) {
    await delay(240);
    const found = db.doctors.find((d) => d.id === id);
    if (!found) throw new Error("We could not find that doctor.");
    return { ...found };
  }
  return http.get<Doctor>(`/doctors/${encodeURIComponent(id)}`);
}

/**
 * Returns available slots for a doctor.
 *
 * Integration target: `GET /api/v1/doctors/{id}/slots?from=&to=`.
 * When the provider integration is not connected the list is empty — the UI
 * then offers external booking or waitlist rather than inventing times.
 */
export async function getDoctorSlots(
  doctorId: string,
  options: { from?: string; to?: string } = {},
): Promise<DoctorSlot[]> {
  if (IS_MOCK) {
    await delay(320);
    const doctor = db.doctors.find((d) => d.id === doctorId);
    if (!doctor) return [];

    // Only doctors linked to the demonstration integration report slots.
    if (doctor.providerIntegrationStatus !== "DEMONSTRATION") return [];

    const from = options.from ? new Date(options.from) : new Date();
    const to = options.to ? new Date(options.to) : new Date(Date.now() + 10 * 864e5);

    const slots: DoctorSlot[] = [];
    const cursor = new Date(from);
    cursor.setHours(0, 0, 0, 0);

    while (cursor <= to) {
      const weekday = cursor.getDay();
      // Demo clinics run Monday–Friday, morning and late-afternoon blocks.
      if (weekday >= 1 && weekday <= 5) {
        const blocks = [
          { hour: 10, minute: 0 },
          { hour: 10, minute: 30 },
          { hour: 11, minute: 0 },
          { hour: 17, minute: 30 },
          { hour: 18, minute: 0 },
        ];
        blocks.forEach((block, index) => {
          const start = new Date(cursor);
          start.setHours(block.hour, block.minute, 0, 0);
          if (start.getTime() < Date.now()) return;
          const end = new Date(start.getTime() + 30 * 60 * 1000);
          slots.push({
            id: `slot-${doctorId}-${start.getTime()}-${index}`,
            doctorId,
            start: start.toISOString(),
            end: end.toISOString(),
            // Deterministic pseudo-availability so the demo is stable per reload.
            available: (start.getDate() + index) % 4 !== 0,
            source: "DEMONSTRATION",
            consultationType: doctor.consultationTypes[0] ?? "IN_PERSON",
          });
        });
      }
      cursor.setDate(cursor.getDate() + 1);
    }

    return slots;
  }

  return http.get<DoctorSlot[]>(`/doctors/${encodeURIComponent(doctorId)}/slots`, {
    query: { from: options.from, to: options.to },
  });
}

/** Hospitals that a doctor is associated with, for the hospital detail page. */
export async function getDoctorsForHospital(hospitalId: string): Promise<Doctor[]> {
  if (IS_MOCK) {
    await delay(240);
    return db.doctors.filter((d) => d.hospitalId === hospitalId).map((d) => ({ ...d }));
  }
  return http.get<Doctor[]>(`/hospitals/${encodeURIComponent(hospitalId)}/doctors`);
}

export interface UpdateDoctorProfileRequest {
  languages?: string[];
  qualifications?: string;
  yearsOfExperience?: number;
  consultationTypes?: Doctor["consultationTypes"];
}

/** Doctor self-service profile update. */
export async function updateDoctorProfile(
  doctorId: string,
  request: UpdateDoctorProfileRequest,
): Promise<Doctor> {
  if (IS_MOCK) {
    await delay(450);
    const index = db.doctors.findIndex((d) => d.id === doctorId);
    if (index === -1) throw new Error("Doctor profile not found.");

    const current = db.doctors[index];
    const updated: Doctor = {
      ...current,
      languages: request.languages ?? current.languages,
      qualifications: request.qualifications ?? current.qualifications,
      yearsOfExperience: request.yearsOfExperience ?? current.yearsOfExperience,
      consultationTypes: request.consultationTypes ?? current.consultationTypes,
    };
    db.doctors[index] = updated;
    return { ...updated };
  }
  return http.patch<Doctor>(`/doctors/${encodeURIComponent(doctorId)}/profile`, request);
}
