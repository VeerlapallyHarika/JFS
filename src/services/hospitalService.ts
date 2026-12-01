import { http } from "./http";
import { IS_MOCK } from "@/config/env";
import type { Hospital, HospitalSearchParams, Paginated } from "@/types";
import { db, delay } from "./mock/db";

/**
 * Hospital directory service.
 *
 * Integration target: `GET /api/v1/hospitals` backed by a verified hospital
 * directory plus a permitted maps/places API for coordinates and distance.
 * While that is not connected, results come from the bundled demonstration
 * dataset and every record is flagged `demoData: true`.
 */

const DEMO_ORIGIN = { latitude: 17.44, longitude: 78.3772 }; // Hitech City, Hyderabad

function haversineKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const R = 6371;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function computeDistanceKm(hospital: Hospital): number | undefined {
  if (hospital.latitude == null || hospital.longitude == null) return undefined;
  return haversineKm(DEMO_ORIGIN, {
    latitude: hospital.latitude,
    longitude: hospital.longitude,
  });
}

function matches(hospital: Hospital, params: HospitalSearchParams): boolean {
  if (params.query) {
    const q = params.query.trim().toLowerCase();
    const haystack = `${hospital.name} ${hospital.locality} ${hospital.addressLine} ${hospital.specialties.join(" ")}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  if (params.specialty && !hospital.specialties.includes(params.specialty)) return false;
  if (params.locality && hospital.locality !== params.locality) return false;
  if (params.hospitalType && hospital.hospitalType !== params.hospitalType) return false;
  if (params.bookingMethod && hospital.bookingMethod !== params.bookingMethod) return false;
  if (params.maxDistanceKm) {
    const distance = computeDistanceKm(hospital);
    if (distance != null && distance > params.maxDistanceKm) return false;
  }
  return true;
}

export async function searchHospitals(
  params: HospitalSearchParams = {},
): Promise<Paginated<Hospital>> {
  if (IS_MOCK) {
    await delay(380);
    const pageSize = params.pageSize ?? 9;
    const filtered = db.hospitals
      .filter((h) => matches(h, params))
      .map((h) => ({ ...h, distanceKm: computeDistanceKm(h) }))
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

    const page = Math.max(1, params.page ?? 1);
    const total = filtered.length;
    const start = (page - 1) * pageSize;

    return {
      items: filtered.slice(start, start + pageSize),
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  return http.get<Paginated<Hospital>>("/hospitals", { query: { ...params } });
}

export async function getHospital(id: string): Promise<Hospital> {
  if (IS_MOCK) {
    await delay(260);
    const found = db.hospitals.find((h) => h.id === id);
    if (!found) throw new Error("We could not find that hospital.");
    return { ...found, distanceKm: computeDistanceKm(found) };
  }
  return http.get<Hospital>(`/hospitals/${encodeURIComponent(id)}`);
}

/** Distinct localities available as filters, derived from the directory. */
export async function getLocalities(): Promise<string[]> {
  if (IS_MOCK) {
    await delay(120);
    return Array.from(new Set(db.hospitals.map((h) => h.locality))).sort();
  }
  return http.get<string[]>("/hospitals/localities");
}

/** Distinct specialties available as filters, derived from the directory. */
export async function getSpecialties(): Promise<string[]> {
  if (IS_MOCK) {
    await delay(120);
    return Array.from(new Set(db.hospitals.flatMap((h) => h.specialties))).sort();
  }
  return http.get<string[]>("/hospitals/specialties");
}
