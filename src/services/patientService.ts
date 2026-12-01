import { http } from "./http";
import { IS_MOCK } from "@/config/env";
import type { PatientProfile } from "@/types";
import { db, delay, currentUserId } from "./mock/db";

/** Patient profile service. Real mode targets `GET/PUT /api/v1/patients/me`. */

export async function getMyProfile(): Promise<PatientProfile> {
  if (IS_MOCK) {
    await delay(300);
    return { ...db.patientProfile };
  }
  return http.get<PatientProfile>("/patients/me");
}

export async function updateMyProfile(patch: Partial<PatientProfile>): Promise<PatientProfile> {
  if (IS_MOCK) {
    await delay(450);
    if (!currentUserId) throw new Error("You need to be signed in to edit your profile.");
    Object.assign(db.patientProfile, patch, { id: db.patientProfile.id });
    return { ...db.patientProfile };
  }
  return http.put<PatientProfile>("/patients/me", patch);
}
