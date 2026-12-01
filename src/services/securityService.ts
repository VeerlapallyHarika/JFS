import { http } from "./http";
import { IS_MOCK } from "@/config/env";
import type { SecurityEvent } from "@/types";
import { db, delay } from "./mock/db";

/**
 * HealthSecureAI security event service.
 *
 * Event summaries are sanitised before they reach the client — they never
 * contain clinical content, raw patient text or untrusted report excerpts.
 *
 * Integration target: `/api/v1/security/events` on Spring Boot.
 */
export async function getSecurityEvents(): Promise<SecurityEvent[]> {
  if (IS_MOCK) {
    await delay(320);
    return db.securityEvents.map((e) => ({ ...e }));
  }
  return http.get<SecurityEvent[]>("/security/events");
}

/** Assessment audit history — available to the patient about their own records. */
export async function getAssessmentAuditTrail(): Promise<SecurityEvent[]> {
  if (IS_MOCK) {
    await delay(300);
    return db.securityEvents
      .filter((e) => e.actorRole === "PATIENT")
      .map((e) => ({ ...e }));
  }
  return http.get<SecurityEvent[]>("/security/audit/assessments");
}
