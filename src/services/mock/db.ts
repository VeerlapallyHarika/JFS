import type {
  Appointment,
  MedicalReport,
  AppNotification,
  SecurityEvent,
  WaitlistEntry,
  Assessment,
  ProviderIntegration,
  SystemHealth,
  DoctorScheduleSlotTemplate,
  User,
  PatientProfile,
} from "@/types";
import { DEMO_HOSPITALS } from "./fixtures/hospitals";
import { DEMO_DOCTORS } from "./fixtures/doctors";
import {
  DEMO_USERS,
  DEMO_PATIENT_PROFILE,
  DEMO_CONSENTS,
  DEMO_NOTIFICATION_PREFERENCES,
} from "./fixtures/users";

/** Simulated network latency so loading states are visible in the prototype. */
export function delay(ms = 420): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Generate an opaque reference such as `MB-7F3KQ2`. */
export function makeReference(prefix = "MB"): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `${prefix}-${out}`;
}

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();
const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString();

/* ------------------------------------------------------------------ */
/* Seed data                                                           */
/* ------------------------------------------------------------------ */

const seedAppointments: Appointment[] = [
  {
    id: "apt-demo-001",
    reference: "MB-DEMO01",
    patientId: "pat-demo-001",
    patientName: "Asha Reddy",
    hospitalId: "hosp-demo-001",
    hospitalName: "Sanjeevani Multi-Speciality Hospital",
    locality: "Gachibowli",
    doctorId: "doc-demo-001",
    doctorName: "Dr. Ananya Rao (Demo Profile)",
    specialty: "General Medicine",
    slotId: "slot-demo-001",
    start: iso(2 * DAY + 3.5 * 60 * 60 * 1000),
    end: iso(2 * DAY + 4 * 60 * 60 * 1000),
    consultationType: "IN_PERSON",
    status: "CONFIRMED",
    bookingChannel: "DEMONSTRATION",
    createdAt: iso(-1 * DAY),
    updatedAt: iso(-1 * DAY),
    confirmationReference: "DEMO-CONF-0001",
    demoData: true,
  },
  {
    id: "apt-demo-002",
    reference: "MB-DEMO02",
    patientId: "pat-demo-001",
    patientName: "Asha Reddy",
    hospitalId: "hosp-demo-002",
    hospitalName: "Vaatsalya Heart & Vascular Institute",
    locality: "Banjara Hills",
    doctorId: "doc-demo-002",
    doctorName: "Dr. Vikram Deshpande (Demo Profile)",
    specialty: "Cardiology",
    start: iso(-9 * DAY),
    end: iso(-9 * DAY + 30 * 60 * 1000),
    consultationType: "IN_PERSON",
    status: "COMPLETED",
    bookingChannel: "EXTERNAL_REFERRAL",
    createdAt: iso(-16 * DAY),
    updatedAt: iso(-9 * DAY),
    confirmationReference: "EXT-REF-88231",
    notes: "External booking handled on the hospital's own website.",
    demoData: true,
  },
  {
    id: "apt-demo-003",
    reference: "MB-DEMO03",
    patientId: "pat-demo-001",
    patientName: "Asha Reddy",
    hospitalId: "hosp-demo-009",
    hospitalName: "Sudha General Hospital",
    locality: "Hitech City",
    doctorId: "doc-demo-005",
    doctorName: "Dr. Fathima Siddiqui (Demo Profile)",
    specialty: "Dermatology",
    start: iso(-21 * DAY),
    end: iso(-21 * DAY + 30 * 60 * 1000),
    consultationType: "VIDEO",
    status: "CANCELLED",
    bookingChannel: "DEMONSTRATION",
    cancellationReason: "Patient cancelled — scheduling conflict.",
    createdAt: iso(-28 * DAY),
    updatedAt: iso(-22 * DAY),
    demoData: true,
  },
  {
    id: "apt-demo-004",
    reference: "MB-DEMO04",
    patientId: "pat-demo-002",
    patientName: "Karthik Varma",
    hospitalId: "hosp-demo-001",
    hospitalName: "Sanjeevani Multi-Speciality Hospital",
    locality: "Gachibowli",
    doctorId: "doc-demo-001",
    doctorName: "Dr. Ananya Rao (Demo Profile)",
    specialty: "General Medicine",
    start: iso(1 * DAY + 1.5 * 60 * 60 * 1000),
    end: iso(1 * DAY + 2 * 60 * 60 * 1000),
    consultationType: "IN_PERSON",
    status: "CONFIRMED",
    bookingChannel: "DEMONSTRATION",
    createdAt: iso(-2 * DAY),
    updatedAt: iso(-2 * DAY),
    confirmationReference: "DEMO-CONF-0004",
    demoData: true,
  },
  {
    id: "apt-demo-005",
    reference: "MB-DEMO05",
    patientId: "pat-demo-003",
    patientName: "Nandini Shah",
    hospitalId: "hosp-demo-001",
    hospitalName: "Sanjeevani Multi-Speciality Hospital",
    locality: "Gachibowli",
    doctorId: "doc-demo-011",
    doctorName: "Dr. Sneha Pillai (Demo Profile)",
    specialty: "General Medicine",
    start: iso(3 * DAY),
    end: iso(3 * DAY + 30 * 60 * 1000),
    consultationType: "VIDEO",
    status: "PENDING",
    bookingChannel: "DEMONSTRATION",
    createdAt: iso(-4 * 60 * 60 * 1000),
    updatedAt: iso(-4 * 60 * 60 * 1000),
    demoData: true,
  },
  {
    id: "apt-demo-006",
    reference: "MB-DEMO06",
    patientId: "pat-demo-004",
    patientName: "Imran Sheikh",
    hospitalId: "hosp-demo-001",
    hospitalName: "Sanjeevani Multi-Speciality Hospital",
    locality: "Gachibowli",
    doctorId: "doc-demo-001",
    doctorName: "Dr. Ananya Rao (Demo Profile)",
    specialty: "General Medicine",
    start: iso(4 * DAY),
    end: iso(4 * DAY + 30 * 60 * 60 * 1000),
    consultationType: "IN_PERSON",
    status: "WAITLISTED",
    bookingChannel: "DEMONSTRATION",
    createdAt: iso(-1 * DAY),
    updatedAt: iso(-1 * DAY),
    demoData: true,
  },
];

const seedReports: MedicalReport[] = [
  {
    id: "rep-demo-001",
    patientId: "pat-demo-001",
    title: "Complete Blood Count — Lab Sample",
    type: "BLOOD_TEST",
    fileName: "sample-cbc-report.pdf",
    mimeType: "application/pdf",
    fileSize: 184_320,
    uploadedAt: iso(-6 * DAY),
    status: "PROCESSED",
    extraction: {
      values: [
        { id: "v1", name: "Haemoglobin", value: "12.8", unit: "g/dL", referenceRange: "12.0 – 15.5", flag: "NORMAL", confidence: "HIGH" },
        { id: "v2", name: "White Blood Cell Count", value: "11.4", unit: "x10^9/L", referenceRange: "4.0 – 11.0", flag: "HIGH", confidence: "HIGH" },
        { id: "v3", name: "Platelet Count", value: "246", unit: "x10^9/L", referenceRange: "150 – 410", flag: "NORMAL", confidence: "MODERATE" },
        { id: "v4", name: "Mean Corpuscular Volume", value: "84.2", unit: "fL", referenceRange: "80 – 100", flag: "NORMAL", confidence: "HIGH" },
      ],
      observations: [
        {
          id: "o1",
          label: "Interpretation note printed on the sample report",
          text: "Values are from a demonstration document created for interface testing. They do not belong to any person.",
        },
      ],
      issues: [
        {
          id: "i1",
          severity: "INFO",
          message: "Sample document — extraction verified against the bundled fixture, not against a real patient file.",
        },
      ],
    },
    aiSummary:
      "This demonstration report shows a white blood cell count marginally above the printed reference range. In a real report, small deviations like this can have many causes and should be interpreted by a qualified professional alongside your symptoms and history.",
    sharedWithProvider: false,
    demoData: true,
  },
  {
    id: "rep-demo-002",
    patientId: "pat-demo-001",
    title: "Chest X-Ray (Sample)",
    type: "IMAGING",
    fileName: "sample-chest-xray.png",
    mimeType: "image/png",
    fileSize: 942_080,
    uploadedAt: iso(-3 * DAY),
    status: "NEEDS_CLARIFICATION",
    extraction: {
      values: [],
      observations: [],
      issues: [
        {
          id: "i2",
          severity: "WARNING",
          message:
            "The uploaded image could not be read reliably. Please upload a clearer document, or consult a qualified professional for an opinion.",
        },
      ],
    },
    sharedWithProvider: false,
    demoData: true,
  },
];

const seedNotifications: AppNotification[] = [
  {
    id: "ntf-001",
    category: "BOOKING_CONFIRMATION",
    title: "Appointment confirmed",
    body: "Your appointment at Sanjeevani Multi-Speciality Hospital has been confirmed by the provider.",
    createdAt: iso(-1 * DAY),
    read: false,
    linkTo: "/patient/appointments/apt-demo-001",
    channels: [
      { channel: "IN_APP", status: "DELIVERED" },
      { channel: "EMAIL", status: "DELIVERED" },
      { channel: "SMS", status: "NOT_APPLICABLE" },
    ],
    demoData: true,
  },
  {
    id: "ntf-002",
    category: "APPOINTMENT_REMINDER",
    title: "Upcoming appointment reminder",
    body: "You have an appointment in 2 days. Please carry a valid photo ID and any reports you want reviewed.",
    createdAt: iso(-10 * 60 * 60 * 1000),
    read: false,
    linkTo: "/patient/appointments/apt-demo-001",
    channels: [
      { channel: "IN_APP", status: "DELIVERED" },
      { channel: "EMAIL", status: "QUEUED" },
    ],
    demoData: true,
  },
  {
    id: "ntf-003",
    category: "WAITLIST_OFFER",
    title: "Waitlist position update",
    body: "You are #2 on the waitlist for Cardiology at Vaatsalya Heart & Vascular Institute.",
    createdAt: iso(-2 * DAY),
    read: true,
    linkTo: "/patient/appointments",
    channels: [{ channel: "IN_APP", status: "DELIVERED" }],
    demoData: true,
  },
  {
    id: "ntf-004",
    category: "CANCELLATION",
    title: "Appointment cancelled",
    body: "Your Dermatology video consultation was cancelled. You can rebook from your appointments page.",
    createdAt: iso(-22 * DAY),
    read: true,
    linkTo: "/patient/appointments",
    channels: [
      { channel: "IN_APP", status: "DELIVERED" },
      { channel: "EMAIL", status: "FAILED" },
    ],
    demoData: true,
  },
  {
    id: "ntf-005",
    category: "ASSESSMENT",
    title: "Assessment ready to review",
    body: "Your health assessment has finished. Open it to review the recommended next step.",
    createdAt: iso(-5 * DAY),
    read: true,
    linkTo: "/patient/assessments",
    channels: [{ channel: "IN_APP", status: "DELIVERED" }],
    demoData: true,
  },
  {
    id: "ntf-006",
    category: "PROVIDER_ERROR",
    title: "Provider sync delayed",
    body: "Slot availability from one connected provider could not be refreshed. Availability shown may be out of date.",
    createdAt: iso(-6 * 60 * 60 * 1000),
    read: false,
    linkTo: "/admin/platform/integrations",
    channels: [{ channel: "IN_APP", status: "DELIVERED" }],
    demoData: true,
  },
];

const seedWaitlist: WaitlistEntry[] = [
  {
    id: "wl-001",
    patientId: "pat-demo-001",
    hospitalId: "hosp-demo-002",
    hospitalName: "Vaatsalya Heart & Vascular Institute",
    doctorId: "doc-demo-002",
    doctorName: "Dr. Vikram Deshpande (Demo Profile)",
    specialty: "Cardiology",
    preferredDateRange: { from: iso(3 * DAY).slice(0, 10), to: iso(10 * DAY).slice(0, 10) },
    preferredTimeBands: ["Morning", "Evening"],
    status: "WAITING",
    position: 2,
    createdAt: iso(-2 * DAY),
    updatedAt: iso(-2 * DAY),
    demoData: true,
  },
];

const seedSecurityEvents: SecurityEvent[] = [
  {
    id: "se-001",
    occurredAt: iso(-40 * 60 * 1000),
    category: "INPUT_VALIDATION",
    severity: "LOW",
    summary: "Assessment description exceeded the accepted length and was truncated.",
    trustClassification: "TRUSTED",
    outcome: "ALLOWED",
    actorRole: "PATIENT",
    demonstration: true,
  },
  {
    id: "se-002",
    occurredAt: iso(-3 * 60 * 60 * 1000),
    category: "PROMPT_INJECTION",
    severity: "HIGH",
    summary:
      "Report text containing instruction-like patterns was quarantined; content was not used to influence the assessment.",
    trustClassification: "SUSPICIOUS",
    outcome: "QUARANTINED",
    actorRole: "PATIENT",
    demonstration: true,
  },
  {
    id: "se-003",
    occurredAt: iso(-9 * 60 * 60 * 1000),
    category: "RATE_LIMIT",
    severity: "MEDIUM",
    summary: "Repeated authentication attempts from one account were throttled.",
    trustClassification: "SUSPICIOUS",
    outcome: "BLOCKED",
    actorRole: "ANONYMOUS",
    demonstration: true,
  },
  {
    id: "se-004",
    occurredAt: iso(-1 * DAY),
    category: "CONSENT",
    severity: "LOW",
    summary: "Patient revoked consent for sharing reports with providers.",
    trustClassification: "TRUSTED",
    outcome: "ALLOWED",
    actorRole: "PATIENT",
    demonstration: true,
  },
  {
    id: "se-005",
    occurredAt: iso(-1.4 * DAY),
    category: "ACCESS_CONTROL",
    severity: "MEDIUM",
    summary: "Request for another patient's report was denied by server-side authorisation.",
    trustClassification: "TRUSTED",
    outcome: "BLOCKED",
    actorRole: "DOCTOR",
    demonstration: true,
  },
];

const seedIntegrations: ProviderIntegration[] = [
  {
    id: "int-001",
    hospitalId: "hosp-demo-007",
    hospitalName: "Sparsh Critical Care Hospital",
    vendor: "Demo Provider Gateway",
    status: "DEMONSTRATION",
    lastSyncAt: iso(-2 * 60 * 60 * 1000),
    detail:
      "Demonstration integration used to exercise the live-booking journey. No real provider is connected and no real slots exist.",
    demoData: true,
  },
  {
    id: "int-002",
    hospitalId: "hosp-demo-001",
    hospitalName: "Sanjeevani Multi-Speciality Hospital",
    vendor: "Not configured",
    status: "NOT_CONNECTED",
    detail: "No provider integration has been configured for this hospital.",
    demoData: true,
  },
  {
    id: "int-003",
    hospitalId: "hosp-demo-005",
    hospitalName: "Nirmal Orthopaedic and Trauma Centre",
    vendor: "Not configured",
    status: "NOT_CONNECTED",
    detail: "No provider integration has been configured for this hospital.",
    demoData: true,
  },
];

const seedSystemHealth: SystemHealth = {
  overall: "DEGRADED",
  checkedAt: iso(-5 * 60 * 1000),
  components: [
    { id: "c1", name: "Web application", status: "OPERATIONAL", detail: "Frontend served normally." },
    { id: "c2", name: "API gateway", status: "OPERATIONAL", detail: "Not yet deployed — running on bundled demo services." },
    { id: "c3", name: "Clinical rules service", status: "NOT_CONFIGURED", detail: "Backend clinical-rules service is not deployed." },
    { id: "c4", name: "Gemini API connector", status: "NOT_CONFIGURED", detail: "No model credentials configured on the backend." },
    { id: "c5", name: "Provider integrations", status: "DEGRADED", detail: "One demonstration integration reporting stale slot data." },
    { id: "c6", name: "Notification delivery", status: "NOT_CONFIGURED", detail: "Email/SMS delivery not configured — in-app notifications only." },
  ],
};

const seedDoctorSchedule: DoctorScheduleSlotTemplate[] = [
  { id: "sch-001", weekday: 1, start: "09:00", end: "13:00", durationMinutes: 20, consultationType: "BOTH", capacity: 12 },
  { id: "sch-002", weekday: 1, start: "17:00", end: "20:00", durationMinutes: 20, consultationType: "IN_PERSON", capacity: 9 },
  { id: "sch-003", weekday: 3, start: "09:00", end: "13:00", durationMinutes: 20, consultationType: "BOTH", capacity: 12 },
  { id: "sch-004", weekday: 5, start: "10:00", end: "14:00", durationMinutes: 30, consultationType: "VIDEO", capacity: 8 },
];

const seedAssessments: Assessment[] = [
  {
    id: "asm-demo-001",
    patientId: "pat-demo-001",
    createdAt: iso(-5 * DAY),
    status: "COMPLETED",
    input: {
      description: "I have had a dry cough for about five days, accompanied by mild fatigue and a low-grade fever that started three days ago.",
      symptomCodes: ["COUGH", "FATIGUE", "FEVER"],
      duration: "FOUR_TO_SEVEN_DAYS",
      severity: "MODERATE",
      age: 34,
      healthContext: "No chronic conditions. Non-smoker.",
      reportIds: ["rep-demo-001"],
    },
    stages: [
      { id: "INPUT_VALIDATION", label: "Input validation", description: "Checked completeness and accepted length.", status: "COMPLETE" },
      { id: "SECURITY_SCREENING", label: "Security screening", description: "Screened for unsafe or instruction-like content.", status: "COMPLETE" },
      { id: "EXTRACTION", label: "Symptom and report extraction", description: "Read symptoms and attached CBC report values.", status: "COMPLETE" },
      { id: "SAFETY_RULES", label: "Clinical safety-rule evaluation", description: "Applied approved safety rules.", status: "COMPLETE" },
      { id: "EXPLANATION", label: "Assessment explanation", description: "Prepared plain-language explanation.", status: "COMPLETE" },
    ],
    security: {
      inputValidation: "PASSED",
      securityScreening: "PASSED",
      trustClassification: "TRUSTED",
      alerts: [],
      isDemonstration: true,
      screenedAt: iso(-5 * DAY),
    },
    result: {
      outcome: "CONSULT_DOCTOR",
      isDiagnosis: false,
      headline: "Consulting a doctor may be appropriate",
      summary: "What you described is worth having assessed by a healthcare professional in the near term. It does not appear to need emergency care right now, but general information alone is not a substitute for an examination.",
      findings: [
        { id: "f-COUGH", label: "Reported symptom", source: "PATIENT_INPUT", value: "Cough" },
        { id: "f-FEVER", label: "Reported symptom", source: "PATIENT_INPUT", value: "Fever" },
        { id: "f-FATIGUE", label: "Reported symptom", source: "PATIENT_INPUT", value: "Fatigue" },
        { id: "f-duration", label: "Reported duration", source: "CONTEXT", value: "4 to 7 days" },
        { id: "f-severity", label: "Reported severity", source: "CONTEXT", value: "moderate" },
        { id: "f-rep-v2", label: "White Blood Cell Count", source: "REPORT_EXTRACTION", value: "11.4", unit: "x10^9/L", referenceRange: "4.0 – 11.0", note: "From “Complete Blood Count — Lab Sample”. Reference ranges are as printed on the source document." },
      ],
      uncertainties: [
        { id: "u-cbc", label: "Mild white cell elevation", explanation: "White blood cell count is slightly above the reference range; requires clinical evaluation alongside symptoms.", severity: "LOW" },
      ],
      rationale: [
        { id: "r-dur", factor: "Duration of symptoms", contribution: "Symptoms persisting 4–7 days warrant a doctor's review rather than watchful waiting." },
        { id: "r-sev", factor: "Moderate reported intensity", contribution: "Moderate severity interfering with normal routines benefits from timely evaluation." },
      ],
      warningSigns: [],
      escalationGuidance: [
        "Book a routine appointment with a general physician within the next 2-3 days.",
        "Stay well hydrated and monitor your temperature twice daily.",
        "Seek immediate emergency care if you experience shortness of breath, chest pain, or sudden high fever.",
      ],
      appliedRuleIds: ["CLIN-RULE-009", "CLIN-RULE-011"],
    },
    demoData: true,
  },
  {
    id: "asm-demo-002",
    patientId: "pat-demo-001",
    createdAt: iso(-18 * DAY),
    status: "COMPLETED",
    input: {
      description: "Mild tension headache at the end of the workday for the past two days after prolonged computer screen use.",
      symptomCodes: ["HEADACHE"],
      duration: "ONE_TO_THREE_DAYS",
      severity: "MILD",
      age: 34,
      reportIds: [],
    },
    stages: [
      { id: "INPUT_VALIDATION", label: "Input validation", description: "Checked completeness and accepted limits.", status: "COMPLETE" },
      { id: "SECURITY_SCREENING", label: "Security screening", description: "Screened input for unsafe patterns.", status: "COMPLETE" },
      { id: "EXTRACTION", label: "Symptom and report extraction", description: "Extracted reported symptoms.", status: "COMPLETE" },
      { id: "SAFETY_RULES", label: "Clinical safety-rule evaluation", description: "Applied approved safety rules.", status: "COMPLETE" },
      { id: "EXPLANATION", label: "Assessment explanation", description: "Prepared plain-language explanation.", status: "COMPLETE" },
    ],
    security: {
      inputValidation: "PASSED",
      securityScreening: "PASSED",
      trustClassification: "TRUSTED",
      alerts: [],
      isDemonstration: true,
      screenedAt: iso(-18 * DAY),
    },
    result: {
      outcome: "SELF_CARE",
      isDiagnosis: false,
      headline: "General self-care information may be appropriate for now",
      summary: "The symptoms you described, at the intensity and duration you reported, are ones that approved safety rules allow to be managed initially with conservative general measures — while watching closely for any change.",
      findings: [
        { id: "f-HEADACHE", label: "Reported symptom", source: "PATIENT_INPUT", value: "Headache" },
        { id: "f-duration", label: "Reported duration", source: "CONTEXT", value: "1 to 3 days" },
        { id: "f-severity", label: "Reported severity", source: "CONTEXT", value: "mild" },
      ],
      uncertainties: [
        { id: "u-no-rep", label: "No report was attached", explanation: "This assessment is based only on what you told us.", severity: "LOW" },
      ],
      rationale: [
        { id: "r-self", factor: "Mild short-duration headache", contribution: "Approved safety rules permit initial conservative monitoring for mild brief symptoms without red flags." },
      ],
      warningSigns: [],
      escalationGuidance: [
        "Rest in a quiet room, stay well hydrated, and reduce screen glare.",
        "Reassess in 48 hours. If symptoms persist or worsen, arrange a doctor visit.",
        "Seek emergency care if you develop sudden severe 'thunderclap' headache, visual disturbance, or neck stiffness.",
      ],
      appliedRuleIds: ["CLIN-RULE-004"],
    },
    demoData: true,
  },
];

const STORAGE_KEY_ASSESSMENTS = "medibridge.mock.assessments";
const STORAGE_KEY_APPOINTMENTS = "medibridge.mock.appointments";
const STORAGE_KEY_NOTIFICATIONS = "medibridge.mock.notifications";
const STORAGE_KEY_USERS = "medibridge.mock.users";
const STORAGE_KEY_PROFILES = "medibridge.mock.profiles";

export function loadStoredUsers(): Array<User & { password: string }> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USERS);
    if (!raw) return [...DEMO_USERS];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return [...DEMO_USERS];

    // Ensure all demo users remain present while including stored users
    const userMap = new Map<string, User & { password: string }>();
    for (const u of DEMO_USERS) {
      userMap.set(u.email.toLowerCase(), u);
    }
    for (const u of parsed) {
      if (u && typeof u.email === "string") {
        userMap.set(u.email.toLowerCase(), u);
      }
    }
    return Array.from(userMap.values());
  } catch {
    return [...DEMO_USERS];
  }
}

export function saveMockUsers(list: Array<User & { password: string }>): void {
  try {
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export function loadStoredProfiles(): Record<string, PatientProfile> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROFILES);
    if (!raw) return { [DEMO_PATIENT_PROFILE.userId]: { ...DEMO_PATIENT_PROFILE } };
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object"
      ? parsed
      : { [DEMO_PATIENT_PROFILE.userId]: { ...DEMO_PATIENT_PROFILE } };
  } catch {
    return { [DEMO_PATIENT_PROFILE.userId]: { ...DEMO_PATIENT_PROFILE } };
  }
}

export function saveMockProfiles(map: Record<string, PatientProfile>): void {
  try {
    localStorage.setItem(STORAGE_KEY_PROFILES, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

export function loadStoredAssessments(): Assessment[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ASSESSMENTS);
    if (!raw) return [...seedAssessments];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as Assessment[]) : [...seedAssessments];
  } catch {
    return [...seedAssessments];
  }
}

export function saveMockAssessments(list: Assessment[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_ASSESSMENTS, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export function loadStoredAppointments(): Appointment[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_APPOINTMENTS);
    if (!raw) return [...seedAppointments];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as Appointment[]) : [...seedAppointments];
  } catch {
    return [...seedAppointments];
  }
}

export function saveMockAppointments(list: Appointment[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_APPOINTMENTS, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

function loadStoredNotifications(): AppNotification[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_NOTIFICATIONS);
    if (!raw) return [...seedNotifications];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as AppNotification[]) : [...seedNotifications];
  } catch {
    return [...seedNotifications];
  }
}

export function saveMockNotifications(list: AppNotification[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_NOTIFICATIONS, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

/* ------------------------------------------------------------------ */
/* Mutable store                                                       */
/* ------------------------------------------------------------------ */

const storedProfiles = loadStoredProfiles();

export const db = {
  users: loadStoredUsers(),
  patientProfiles: storedProfiles,
  get patientProfile(): PatientProfile {
    const uid = currentUserId;
    if (uid && this.patientProfiles[uid]) {
      return this.patientProfiles[uid];
    }
    // Fall back to active patient profile in storedProfiles or demo
    const active = Object.values(this.patientProfiles).find((p) => p.userId === uid);
    if (active) return active;
    return this.patientProfiles[DEMO_PATIENT_PROFILE.userId] ?? { ...DEMO_PATIENT_PROFILE };
  },
  set patientProfile(profile: PatientProfile) {
    this.patientProfiles[profile.userId] = profile;
    saveMockProfiles(this.patientProfiles);
  },
  consents: DEMO_CONSENTS.map((c) => ({ ...c })),
  notificationPreferences: {
    ...DEMO_NOTIFICATION_PREFERENCES,
    categories: { ...DEMO_NOTIFICATION_PREFERENCES.categories },
  },
  hospitals: [...DEMO_HOSPITALS],
  doctors: [...DEMO_DOCTORS],
  appointments: loadStoredAppointments(),
  reports: [...seedReports],
  notifications: loadStoredNotifications(),
  waitlist: [...seedWaitlist],
  assessments: loadStoredAssessments(),
  securityEvents: [...seedSecurityEvents],
  integrations: [...seedIntegrations],
  systemHealth: seedSystemHealth,
  doctorSchedule: [...seedDoctorSchedule],
};

/** Current mock session user id, set by authService on sign-in. */
export let currentUserId: string | null = readInitialUserId();

/**
 * Rehydrate the session user after a page reload: the token lives in
 * localStorage, so the mock store must pick it back up or every refresh
 * would silently sign the user out.
 */
function readInitialUserId(): string | null {
  try {
    const raw = localStorage.getItem("medibridge.user");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { id?: string };
    return typeof parsed.id === "string" ? parsed.id : null;
  } catch {
    return null;
  }
}

export function setCurrentUserId(id: string | null): void {
  currentUserId = id;
}
