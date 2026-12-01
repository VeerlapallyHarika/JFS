import { http } from "./http";
import { IS_MOCK } from "@/config/env";
import type { WaitlistEntry } from "@/types";
import { db, delay, currentUserId, saveMockNotifications } from "./mock/db";

/** Waitlist service. Integration target: `/api/v1/waitlist`. */

export interface EnrollWaitlistRequest {
  hospitalId: string;
  doctorId?: string;
  specialty: string;
  preferredDateRange: { from: string; to: string };
  preferredTimeBands: string[];
}

export async function getMyWaitlist(): Promise<WaitlistEntry[]> {
  if (IS_MOCK) {
    await delay(280);
    return db.waitlist
      .filter((w) => w.patientId === db.patientProfile.id)
      .map((w) => ({ ...w }));
  }
  return http.get<WaitlistEntry[]>("/waitlist/me");
}

export async function enrollInWaitlist(
  request: EnrollWaitlistRequest,
): Promise<WaitlistEntry> {
  if (IS_MOCK) {
    await delay(650);
    if (!currentUserId) throw new Error("Your session has expired. Please sign in again.");

    const hospital = db.hospitals.find((h) => h.id === request.hospitalId);
    if (!hospital) throw new Error("That hospital is no longer in the directory.");

    const existing = db.waitlist.find(
      (w) =>
        w.patientId === db.patientProfile.id &&
        w.hospitalId === request.hospitalId &&
        w.specialty === request.specialty &&
        w.status === "WAITING",
    );
    if (existing) {
      throw Object.assign(
        new Error("You are already on this waitlist. We will notify you if an opening appears."),
        { status: 409, code: "ALREADY_ENROLLED" },
      );
    }

    const doctor = request.doctorId
      ? db.doctors.find((d) => d.id === request.doctorId)
      : undefined;

    const entry: WaitlistEntry = {
      id: `wl-${Date.now()}`,
      patientId: db.patientProfile.id,
      hospitalId: hospital.id,
      hospitalName: hospital.name,
      doctorId: doctor?.id,
      doctorName: doctor?.name,
      specialty: request.specialty,
      preferredDateRange: request.preferredDateRange,
      preferredTimeBands: request.preferredTimeBands,
      status: "WAITING",
      position: db.waitlist.filter((w) => w.hospitalId === hospital.id).length + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      demoData: true,
    };
    db.waitlist.unshift(entry);
    return { ...entry };
  }
  return http.post<WaitlistEntry>("/waitlist", request);
}

export async function leaveWaitlist(id: string): Promise<void> {
  if (IS_MOCK) {
    await delay(400);
    const index = db.waitlist.findIndex((w) => w.id === id);
    if (index >= 0) {
      db.waitlist[index].status = "CANCELLED";
      db.waitlist[index].updatedAt = new Date().toISOString();
    }
    return;
  }
  return http.delete<void>(`/waitlist/${encodeURIComponent(id)}`);
}

/**
 * Hospital admin: update a waitlist entry status (e.g. offer a slot, reject, or re-queue).
 * Integration target: PATCH /api/v1/waitlist/{id}/status
 */
export async function updateWaitlistStatus(
  id: string,
  status: WaitlistEntry["status"],
  notes?: string,
): Promise<WaitlistEntry> {
  if (IS_MOCK) {
    await delay(500);
    const found = db.waitlist.find((w) => w.id === id);
    if (!found) throw new Error("We could not find that waitlist entry.");

    found.status = status;
    found.updatedAt = new Date().toISOString();

    // Notify the patient
    const title =
      status === "OFFERED"
        ? "A slot has opened up"
        : status === "CANCELLED"
          ? "Waitlist request declined"
          : `Waitlist status updated`;

    const body =
      status === "OFFERED"
        ? `An opening is available at ${found.hospitalName} for ${found.specialty}. Please respond promptly to keep your place.`
        : status === "CANCELLED"
          ? `Your waitlist request at ${found.hospitalName} for ${found.specialty} has been declined.${notes ? ` Reason: ${notes}` : ""}`
          : `Your waitlist status at ${found.hospitalName} was updated to ${status.toLowerCase()}.`;

    db.notifications.unshift({
      id: `ntf-${Date.now()}`,
      category: "WAITLIST_OFFER",
      title,
      body,
      createdAt: new Date().toISOString(),
      read: false,
      linkTo: "/patient/appointments",
      channels: [{ channel: "IN_APP", status: "DELIVERED" }],
      demoData: true,
    });
    saveMockNotifications(db.notifications);

    return { ...found };
  }
  return http.patch<WaitlistEntry>(`/waitlist/${encodeURIComponent(id)}/status`, {
    status,
    notes,
  });
}
