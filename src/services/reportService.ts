import { http } from "./http";
import { IS_MOCK } from "@/config/env";
import type { MedicalReport, ReportType } from "@/types";
import { db, delay, currentUserId } from "./mock/db";

/**
 * Medical report service.
 *
 * Uploads are validated on the client (type + size) and again on the server.
 * Extracted raw values are returned separately from any AI-generated summary
 * so the UI can present them as distinct, clearly attributed content.
 *
 * Integration target: `POST/GET /api/v1/reports` (multipart) on Spring Boot.
 */

export const MAX_REPORT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const ACCEPTED_REPORT_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
] as const;

export const ACCEPTED_REPORT_EXTENSIONS = ".pdf,.jpg,.jpeg,.png";

export interface UploadReportInput {
  title: string;
  type: ReportType;
  file: File;
  /** Called with 0–100 as the upload progresses (real XHR progress in API mode). */
  onProgress?: (percent: number) => void;
}

export function validateReportFile(file: File): string | null {
  if (!ACCEPTED_REPORT_MIME_TYPES.includes(file.type as (typeof ACCEPTED_REPORT_MIME_TYPES)[number])) {
    return "Unsupported format. Please upload a PDF, JPG or PNG file.";
  }
  if (file.size > MAX_REPORT_SIZE_BYTES) {
    return "This file is larger than 10 MB. Please upload a smaller document.";
  }
  if (file.size === 0) {
    return "This file appears to be empty. Please choose a different document.";
  }
  return null;
}

/** Deterministic demo "extraction" — never invents values for unreadable files. */
function extractForDemo(fileName: string): MedicalReport {
  const timestamp = new Date().toISOString();
  const looksReadable = !/blur|scan|photo|img/i.test(fileName);

  if (!looksReadable) {
    return {
      id: `rep-${Date.now()}`,
      patientId: db.patientProfile.id,
      title: fileName,
      type: "OTHER",
      fileName,
      mimeType: "application/pdf",
      fileSize: 0,
      uploadedAt: timestamp,
      status: "NEEDS_CLARIFICATION",
      extraction: {
        values: [],
        observations: [],
        issues: [
          {
            id: `i-${Date.now()}`,
            severity: "WARNING",
            message:
              "We could not read this document reliably. Please upload a clearer document, or consult a qualified professional for an opinion.",
          },
        ],
      },
      sharedWithProvider: false,
      demoData: true,
    };
  }

  return {
    id: `rep-${Date.now()}`,
    patientId: db.patientProfile.id,
    title: fileName,
    type: "OTHER",
    fileName,
    mimeType: "application/pdf",
    fileSize: 0,
    uploadedAt: timestamp,
    status: "PARTIALLY_PROCESSED",
    extraction: {
      values: [
        {
          id: `v-${Date.now()}-1`,
          name: "Extraction incomplete",
          confidence: "LOW",
          flag: "UNDETERMINED",
        },
      ],
      observations: [],
      issues: [
        {
          id: `i-${Date.now()}-1`,
          severity: "INFO",
          message:
            "This demonstration upload is not attached to a real document, so no laboratory values were extracted. Connect the Spring Boot report service to enable extraction.",
        },
      ],
    },
    sharedWithProvider: false,
    demoData: true,
  };
}

export async function uploadReport(input: UploadReportInput): Promise<MedicalReport> {
  const validationError = validateReportFile(input.file);
  if (validationError) {
    throw Object.assign(new Error(validationError), { status: 400, code: "INVALID_FILE" });
  }

  if (IS_MOCK) {
    // Simulate progress so the UI's progress bar and states are exercised.
    for (let percent = 0; percent <= 100; percent += 20) {
      await delay(120);
      input.onProgress?.(percent);
    }

    if (!currentUserId) throw new Error("Your session has expired. Please sign in again.");

    const record = extractForDemo(input.file.name);
    record.title = input.title || input.file.name;
    record.type = input.type;
    record.fileName = input.file.name;
    record.mimeType = input.file.type;
    record.fileSize = input.file.size;
    db.reports.unshift(record);
    return { ...record };
  }

  const form = new FormData();
  form.append("file", input.file);
  form.append("title", input.title);
  form.append("type", input.type);

  return http.post<MedicalReport>("/reports", form, {
    // Real upload progress requires XMLHttpRequest; fetch cannot report it.
    // The Spring Boot service returns immediately and processes asynchronously.
  });
}

export async function getMyReports(): Promise<MedicalReport[]> {
  if (IS_MOCK) {
    await delay(320);
    return db.reports.filter((r) => r.patientId === db.patientProfile.id).map((r) => ({ ...r }));
  }
  return http.get<MedicalReport[]>("/reports");
}

export async function getReport(id: string): Promise<MedicalReport> {
  if (IS_MOCK) {
    await delay(240);
    const found = db.reports.find((r) => r.id === id);
    if (!found) throw new Error("We could not find that report.");
    return { ...found };
  }
  return http.get<MedicalReport>(`/reports/${encodeURIComponent(id)}`);
}

export async function removeReport(id: string): Promise<void> {
  if (IS_MOCK) {
    await delay(400);
    const index = db.reports.findIndex((r) => r.id === id);
    if (index >= 0) db.reports.splice(index, 1);
    return;
  }
  return http.delete<void>(`/reports/${encodeURIComponent(id)}`);
}

/**
 * Share a report with a provider. Requires the matching consent to be granted;
 * the backend re-checks this server-side.
 */
export async function shareReport(id: string, hospitalId: string): Promise<MedicalReport> {
  if (IS_MOCK) {
    await delay(500);
    const consent = db.consents.find((c) => c.type === "SHARING_WITH_PROVIDER");
    if (consent?.status !== "GRANTED") {
      throw Object.assign(
        new Error(
          "Sharing is turned off. Grant the provider-sharing consent on the Privacy and Consent page first.",
        ),
        { status: 403, code: "CONSENT_REQUIRED" },
      );
    }
    const found = db.reports.find((r) => r.id === id);
    if (!found) throw new Error("We could not find that report.");
    found.sharedWithProvider = true;
    found.sharedHospitalId = hospitalId;
    return { ...found };
  }
  return http.post<MedicalReport>(`/reports/${encodeURIComponent(id)}/share`, { hospitalId });
}

export async function unshareReport(id: string): Promise<MedicalReport> {
  if (IS_MOCK) {
    await delay(400);
    const found = db.reports.find((r) => r.id === id);
    if (!found) throw new Error("We could not find that report.");
    found.sharedWithProvider = false;
    found.sharedHospitalId = undefined;
    return { ...found };
  }
  return http.post<MedicalReport>(`/reports/${encodeURIComponent(id)}/unshare`);
}

/** Doctor / provider facing: retrieves reports shared by a patient. */
export async function getSharedReportsForPatient(
  patientId: string,
  hospitalId?: string,
): Promise<MedicalReport[]> {
  if (IS_MOCK) {
    await delay(300);
    return db.reports
      .filter((r) => r.patientId === patientId)
      .filter((r) => r.sharedWithProvider && (hospitalId ? r.sharedHospitalId === hospitalId : true))
      .map((r) => ({ ...r }));
  }
  return http.get<MedicalReport[]>(`/patients/${encodeURIComponent(patientId)}/shared-reports`, {
    query: { hospitalId },
  });
}
