import { http } from "./http";
import { IS_MOCK } from "@/config/env";
import type { ConsentRecord, ConsentType } from "@/types";
import { db, delay, currentUserId } from "./mock/db";

/** Consent service. Real mode targets `/api/v1/consents`. */

export async function getMyConsents(): Promise<ConsentRecord[]> {
  if (IS_MOCK) {
    await delay(280);
    return db.consents.map((c) => ({ ...c }));
  }
  return http.get<ConsentRecord[]>("/consents");
}

export async function setConsent(type: ConsentType, granted: boolean): Promise<ConsentRecord> {
  if (IS_MOCK) {
    await delay(400);
    if (!currentUserId) throw new Error("You need to be signed in to change consent settings.");
    const record = db.consents.find((c) => c.type === type);
    if (!record) throw new Error("Unknown consent type.");
    const timestamp = new Date().toISOString();
    if (granted) {
      record.status = "GRANTED";
      record.grantedAt = timestamp;
      record.revokedAt = undefined;
    } else {
      record.status = "REVOKED";
      record.revokedAt = timestamp;
    }
    return { ...record };
  }
  return http.post<ConsentRecord>("/consents", { type, granted });
}
