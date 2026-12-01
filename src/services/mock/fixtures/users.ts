import type { PatientProfile, User, ConsentRecord, NotificationPreferences } from "@/types";

/**
 * Demonstration accounts.
 *
 * These are fake accounts for local prototyping only. No real credentials are
 * stored here — every account uses the same well-known demo password so that
 * reviewers can sign in quickly. Real authentication is handled by Spring
 * Security + JWT on the backend (`/api/v1/auth/login`).
 */

export const DEMO_PASSWORD = "Demo@1234";

const created = new Date("2026-08-14T10:15:00+05:30").toISOString();

export const DEMO_USERS: Array<User & { password: string }> = [
  {
    id: "user-patient-001",
    fullName: "Asha Reddy",
    email: "asha.reddy@example.com",
    phone: "+91 98490 11111",
    role: "PATIENT",
    createdAt: created,
    emailVerified: true,
    password: DEMO_PASSWORD,
  },
  {
    id: "user-doctor-001",
    fullName: "Dr. Ananya Rao",
    email: "ananya.rao@example.com",
    phone: "+91 98490 22222",
    role: "DOCTOR",
    doctorId: "doc-demo-001",
    hospitalId: "hosp-demo-001",
    createdAt: created,
    emailVerified: true,
    password: DEMO_PASSWORD,
  },
  {
    id: "user-hadmin-001",
    fullName: "Ramesh Kumar",
    email: "ramesh.kumar@example.com",
    phone: "+91 98490 33333",
    role: "HOSPITAL_ADMIN",
    hospitalId: "hosp-demo-001",
    createdAt: created,
    emailVerified: true,
    password: DEMO_PASSWORD,
  },
  {
    id: "user-padmin-001",
    fullName: "Priya Nair",
    email: "priya.nair@example.com",
    phone: "+91 98490 44444",
    role: "PLATFORM_ADMIN",
    createdAt: created,
    emailVerified: true,
    password: DEMO_PASSWORD,
  },
];

export const DEMO_PATIENT_PROFILE: PatientProfile = {
  id: "pat-demo-001",
  userId: "user-patient-001",
  fullName: "Asha Reddy",
  email: "asha.reddy@example.com",
  phone: "+91 98490 11111",
  dateOfBirth: "1991-06-14",
  sex: "female",
  bloodGroup: "B+",
  city: "Hyderabad",
  state: "Telangana",
  emergencyContactName: "Suresh Reddy",
  emergencyContactPhone: "+91 98490 55555",
  healthContext: "Mild asthma since childhood. No regular medication.",
  knownConditions: ["Asthma"],
  currentMedications: ["Inhaler (salbutamol, as needed)"],
  allergies: ["Dust"],
  createdAt: created,
};

export const DEMO_CONSENTS: ConsentRecord[] = [
  {
    id: "consent-001",
    type: "REPORT_PROCESSING",
    status: "GRANTED",
    description:
      "Allows MediBridge AI to extract values from reports you upload so they can be shown back to you in a structured form.",
    grantedAt: new Date("2026-09-02T11:00:00+05:30").toISOString(),
    policyVersion: "2026-08-01",
  },
  {
    id: "consent-002",
    type: "SHARING_WITH_PROVIDER",
    status: "REVOKED",
    description:
      "Allows sharing of selected reports with a hospital or doctor when you request an appointment.",
    grantedAt: new Date("2026-09-02T11:00:00+05:30").toISOString(),
    revokedAt: new Date("2026-10-01T16:20:00+05:30").toISOString(),
    policyVersion: "2026-08-01",
  },
  {
    id: "consent-003",
    type: "EMAIL_REMINDERS",
    status: "GRANTED",
    description: "Allows appointment reminders and booking updates by email.",
    grantedAt: new Date("2026-09-02T11:00:00+05:30").toISOString(),
    policyVersion: "2026-08-01",
  },
  {
    id: "consent-004",
    type: "SMS_REMINDERS",
    status: "PENDING",
    description: "Allows appointment reminders and booking updates by SMS.",
    policyVersion: "2026-08-01",
  },
  {
    id: "consent-005",
    type: "ANALYTICS",
    status: "GRANTED",
    description:
      "Allows anonymous usage analytics (page views, errors). Never includes symptoms, reports or appointment details.",
    grantedAt: new Date("2026-09-02T11:00:00+05:30").toISOString(),
    policyVersion: "2026-08-01",
  },
];

export const DEMO_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  emailEnabled: true,
  smsEnabled: false,
  reminderHoursBefore: 24,
  categories: {
    BOOKING_CONFIRMATION: true,
    APPOINTMENT_REMINDER: true,
    CANCELLATION: true,
    RESCHEDULE: true,
    WAITLIST_OFFER: true,
    PROVIDER_ERROR: false,
    SECURITY: true,
    ASSESSMENT: true,
  },
};
