/**
 * MediBridge AI — shared domain models.
 *
 * These TypeScript models are the contract between the UI and the service
 * layer. They intentionally mirror the JSON shapes expected from the Spring
 * Boot REST API (`/api/v1/...`) so that switching `VITE_DATA_MODE` from
 * `mock` to `development` does not require UI changes.
 */

/* ------------------------------------------------------------------ */
/* Identity, roles, auth                                               */
/* ------------------------------------------------------------------ */

export type Role = "PATIENT" | "DOCTOR" | "HOSPITAL_ADMIN" | "PLATFORM_ADMIN";

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: Role;
  /** Hospital this admin user belongs to (hospital admins only). */
  hospitalId?: string;
  /** Provider (doctor) identifier this user is linked to (doctors only). */
  doctorId?: string;
  createdAt: string;
  emailVerified: boolean;
}

export interface AuthSession {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  acceptTerms: boolean;
  /** Patients acknowledge the platform is informational, not diagnostic. */
  acknowledgeNotADiagnosis: boolean;
}

/* ------------------------------------------------------------------ */
/* Patient profile & consent                                           */
/* ------------------------------------------------------------------ */

export type Sex = "female" | "male" | "other" | "prefer_not_to_say";

export interface PatientProfile {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  sex?: Sex;
  bloodGroup?: string;
  city?: string;
  state?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  /** Free-text context the patient wants clinicians to know. */
  healthContext?: string;
  knownConditions?: string[];
  currentMedications?: string[];
  allergies?: string[];
  createdAt: string;
}

export type ConsentType =
  | "REPORT_PROCESSING"
  | "SHARING_WITH_PROVIDER"
  | "EMAIL_REMINDERS"
  | "SMS_REMINDERS"
  | "ANALYTICS";

export type ConsentStatus = "GRANTED" | "REVOKED" | "PENDING";

export interface ConsentRecord {
  id: string;
  type: ConsentType;
  status: ConsentStatus;
  description: string;
  grantedAt?: string;
  revokedAt?: string;
  /** Version of the consent text the user accepted. */
  policyVersion: string;
}

/* ------------------------------------------------------------------ */
/* Security (HealthSecureAI)                                           */
/* ------------------------------------------------------------------ */

export type TrustClassification = "TRUSTED" | "SUSPICIOUS" | "MALICIOUS";

/** Explicitly labelled as demonstration results in mock mode. */
export interface SecurityScreeningResult {
  inputValidation: "PASSED" | "FAILED";
  securityScreening: "PASSED" | "FLAGGED" | "BLOCKED";
  trustClassification: TrustClassification;
  /** Sanitized, human-readable reasons. Never raw attacker-controlled text. */
  alerts: SecurityAlert[];
  isDemonstration: boolean;
  screenedAt: string;
}

export interface SecurityAlert {
  id: string;
  code: string;
  severity: "INFO" | "WARNING" | "BLOCKING";
  /** Sanitized explanation safe to render. */
  message: string;
  /** Where the alert occurred, e.g. "symptom description", "report filename". */
  surface: string;
}

export interface SecurityEvent {
  id: string;
  occurredAt: string;
  category:
    | "AUTH"
    | "INPUT_VALIDATION"
    | "PROMPT_INJECTION"
    | "RATE_LIMIT"
    | "CONSENT"
    | "ACCESS_CONTROL";
  severity: "LOW" | "MEDIUM" | "HIGH";
  /** Sanitized summary — never contains clinical content. */
  summary: string;
  trustClassification: TrustClassification;
  outcome: "ALLOWED" | "QUARANTINED" | "BLOCKED";
  actorRole: Role | "ANONYMOUS";
  demonstration: boolean;
}

/* ------------------------------------------------------------------ */
/* Health assessment                                                   */
/* ------------------------------------------------------------------ */

export type SymptomDuration =
  | "LESS_THAN_24H"
  | "ONE_TO_THREE_DAYS"
  | "FOUR_TO_SEVEN_DAYS"
  | "ONE_TO_FOUR_WEEKS"
  | "MORE_THAN_A_MONTH"
  | "UNKNOWN";

export type ReportedSeverity = "MILD" | "MODERATE" | "SEVERE";

/** Red-flag symptoms checked BEFORE any AI processing. */
export interface EmergencyWarningSign {
  id: string;
  label: string;
  description: string;
}

export interface AssessmentInput {
  /** Natural-language symptom description. */
  description: string;
  /** Selected symptom codes from the curated list. */
  symptomCodes: string[];
  duration: SymptomDuration;
  severity: ReportedSeverity;
  age?: number;
  sex?: Sex;
  healthContext?: string;
  /** Report upload references (ids produced by reportService). */
  reportIds: string[];
}

export type AssessmentStageId =
  | "INPUT_VALIDATION"
  | "SECURITY_SCREENING"
  | "EXTRACTION"
  | "SAFETY_RULES"
  | "EXPLANATION";

export interface AssessmentStage {
  id: AssessmentStageId;
  label: string;
  description: string;
  status: "PENDING" | "RUNNING" | "COMPLETE" | "SKIPPED";
}

export type OutcomeCategory =
  | "SELF_CARE"
  | "CONSULT_DOCTOR"
  | "URGENT_EVALUATION"
  | "EMERGENCY_CARE"
  | "INSUFFICIENT_INFORMATION";

export interface Finding {
  id: string;
  /** What was observed. */
  label: string;
  /** Where it came from — patient input, report value, or clinical rule. */
  source: "PATIENT_INPUT" | "REPORT_EXTRACTION" | "SAFETY_RULE" | "CONTEXT";
  /** The value itself. Never fabricated — absent values are not rendered. */
  value?: string;
  referenceRange?: string;
  unit?: string;
  note?: string;
}

export interface Uncertainty {
  id: string;
  label: string;
  explanation: string;
  severity: "LOW" | "MODERATE" | "HIGH";
}

export interface AssessmentResult {
  outcome: OutcomeCategory;
  headline: string;
  summary: string;
  findings: Finding[];
  uncertainties: Uncertainty[];
  /** Human-readable factors behind the recommendation. */
  rationale: Array<{ id: string; factor: string; contribution: string }>;
  warningSigns: EmergencyWarningSign[];
  /** When to seek further medical care. */
  escalationGuidance: string[];
  /** Approved clinical rule ids that produced this outcome. */
  appliedRuleIds: string[];
  /** Explicitly false for the prototype: never a definitive diagnosis. */
  isDiagnosis: false;
}

export interface Assessment {
  id: string;
  patientId: string;
  createdAt: string;
  status: "IN_PROGRESS" | "COMPLETED" | "BLOCKED";
  input: AssessmentInput;
  stages: AssessmentStage[];
  security: SecurityScreeningResult;
  result: AssessmentResult | null;
  /** The raw, patient-visible inputs echoed back for review. */
  demoData: boolean;
}

/* ------------------------------------------------------------------ */
/* Medical reports                                                     */
/* ------------------------------------------------------------------ */

export type ReportType =
  | "BLOOD_TEST"
  | "URINE_TEST"
  | "IMAGING"
  | "PRESCRIPTION"
  | "DISCHARGE_SUMMARY"
  | "VITAL_SIGNS"
  | "OTHER";

export type ReportProcessingStatus =
  | "UPLOADED"
  | "PROCESSING"
  | "PROCESSED"
  | "PARTIALLY_PROCESSED"
  | "FAILED"
  | "NEEDS_CLARIFICATION";

export interface ExtractedValue {
  id: string;
  name: string;
  value?: string;
  unit?: string;
  referenceRange?: string;
  flag?: "NORMAL" | "LOW" | "HIGH" | "UNDETERMINED";
  /** Extraction confidence label — not a fabricated numeric score. */
  confidence: "HIGH" | "MODERATE" | "LOW";
}

export interface ReportExtraction {
  values: ExtractedValue[];
  /** Non-value observations such as "impression" sections. */
  observations: Array<{ id: string; label: string; text: string }>;
  /** OCR / parsing problems reported honestly. */
  issues: Array<{ id: string; severity: "INFO" | "WARNING"; message: string }>;
}

export interface MedicalReport {
  id: string;
  patientId: string;
  title: string;
  type: ReportType;
  fileName: string;
  mimeType: string;
  fileSize: number;
  uploadedAt: string;
  status: ReportProcessingStatus;
  /** Extracted raw values — kept separate from any AI explanation. */
  extraction: ReportExtraction | null;
  /** Plain-language explanation, clearly labelled as AI-generated. */
  aiSummary?: string;
  sharedWithProvider: boolean;
  sharedHospitalId?: string;
  /** True for all prototype records. */
  demoData: boolean;
}

/* ------------------------------------------------------------------ */
/* Hospitals (Hyderabad directory)                                     */
/* ------------------------------------------------------------------ */

export type VerificationStatus =
  | "VERIFIED_DIRECTORY"
  | "UNVERIFIED"
  | "VERIFICATION_PENDING"
  | "DEMONSTRATION_RECORD";

export type BookingMethod =
  | "NONE"
  | "EXTERNAL_OFFICIAL"
  | "PHONE"
  | "LIVE_INTEGRATION"
  | "DEMONSTRATION";

export type ProviderIntegrationStatus =
  | "NOT_CONNECTED"
  | "CONNECTED"
  | "DEGRADED"
  | "DEMONSTRATION";

export interface Hospital {
  id: string;
  name: string;
  addressLine: string;
  locality: string;
  city: string;
  state: string;
  pincode: string;
  /** Coordinates when available from the directory source. */
  latitude?: number;
  longitude?: number;
  specialties: string[];
  phone?: string;
  /** Only present when confirmed against an official source. */
  website?: string;
  /** Official external booking page, when confirmed. */
  externalBookingUrl?: string;
  hospitalType: "MULTI_SPECIALITY" | "SINGLE_SPECIALITY" | "CLINIC" | "GOVERNMENT";
  dataSource: string;
  verificationStatus: VerificationStatus;
  lastVerifiedAt: string;
  bookingMethod: BookingMethod;
  providerIntegrationStatus: ProviderIntegrationStatus;
  /** Distance from the search origin, computed by the discovery service. */
  distanceKm?: number;
  description?: string;
  facilities: string[];
  demoData: boolean;
}

export interface HospitalSearchParams {
  query?: string;
  specialty?: string;
  locality?: string;
  hospitalType?: Hospital["hospitalType"] | "";
  bookingMethod?: BookingMethod | "";
  maxDistanceKm?: number;
  page?: number;
  pageSize?: number;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/* ------------------------------------------------------------------ */
/* Doctors & slots                                                     */
/* ------------------------------------------------------------------ */

export interface Doctor {
  id: string;
  name: string;
  /** Verified qualifications only; empty string when not verified. */
  qualifications: string;
  qualificationVerified: boolean;
  specialty: string;
  hospitalId: string;
  hospitalName: string;
  locality: string;
  consultationTypes: Array<"IN_PERSON" | "VIDEO">;
  yearsOfExperience?: number;
  languages: string[];
  externalBookingUrl?: string;
  dataSource: string;
  verificationStatus: VerificationStatus;
  lastVerifiedAt: string;
  providerIntegrationStatus: ProviderIntegrationStatus;
  demoData: boolean;
}

/** An appointment slot is only ever surfaced when returned by a connected provider. */
export interface DoctorSlot {
  id: string;
  doctorId: string;
  start: string;
  end: string;
  available: boolean;
  /** Where the slot came from. */
  source: "PROVIDER_INTEGRATION" | "DEMONSTRATION";
  consultationType: "IN_PERSON" | "VIDEO";
}

export interface DoctorSearchParams {
  query?: string;
  specialty?: string;
  hospitalId?: string;
  locality?: string;
  consultationType?: "IN_PERSON" | "VIDEO" | "";
  page?: number;
  pageSize?: number;
}

/* ------------------------------------------------------------------ */
/* Appointments & waitlist                                             */
/* ------------------------------------------------------------------ */

export type AppointmentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CANCELLED"
  | "COMPLETED"
  | "REJECTED"
  | "WAITLISTED";

export interface Appointment {
  id: string;
  reference: string;
  patientId: string;
  patientName?: string;
  hospitalId: string;
  hospitalName: string;
  locality: string;
  doctorId?: string;
  doctorName?: string;
  specialty: string;
  slotId?: string;
  start: string;
  end: string;
  consultationType: "IN_PERSON" | "VIDEO";
  status: AppointmentStatus;
  /** How the appointment was created. */
  bookingChannel: "LIVE_INTEGRATION" | "EXTERNAL_REFERRAL" | "DEMONSTRATION";
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
  /** Provider/backend-confirmed reference. Absent until confirmed. */
  confirmationReference?: string;
  notes?: string;
  demoData: boolean;
}

export interface CreateAppointmentRequest {
  hospitalId: string;
  doctorId?: string;
  specialty: string;
  /** Optional: only required when the hospital supports instant slot booking. */
  slotId?: string;
  consultationType: "IN_PERSON" | "VIDEO";
  reason?: string;
  patientNotes?: string;
}

export type WaitlistStatus =
  | "WAITING"
  | "OFFERED"
  | "ACCEPTED"
  | "EXPIRED"
  | "CANCELLED";

export interface WaitlistEntry {
  id: string;
  patientId: string;
  hospitalId: string;
  hospitalName: string;
  doctorId?: string;
  doctorName?: string;
  specialty: string;
  preferredDateRange: { from: string; to: string };
  preferredTimeBands: string[];
  status: WaitlistStatus;
  position?: number;
  createdAt: string;
  updatedAt: string;
  /** Set when an opening was offered to the patient. */
  offeredSlotStart?: string;
  offerExpiresAt?: string;
  demoData: boolean;
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

export type NotificationCategory =
  | "BOOKING_CONFIRMATION"
  | "APPOINTMENT_REMINDER"
  | "CANCELLATION"
  | "RESCHEDULE"
  | "WAITLIST_OFFER"
  | "PROVIDER_ERROR"
  | "SECURITY"
  | "ASSESSMENT";

export type DeliveryChannel = "IN_APP" | "EMAIL" | "SMS";

export type DeliveryStatus = "QUEUED" | "DELIVERED" | "FAILED" | "NOT_APPLICABLE";

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  /** Body text. Must never contain sensitive clinical findings in previews. */
  body: string;
  createdAt: string;
  read: boolean;
  /** Links to the relevant resource, e.g. appointment detail. */
  linkTo?: string;
  channels: Array<{ channel: DeliveryChannel; status: DeliveryStatus }>;
  demoData: boolean;
}

export interface NotificationPreferences {
  emailEnabled: boolean;
  smsEnabled: boolean;
  reminderHoursBefore: number;
  categories: Record<NotificationCategory, boolean>;
}

/* ------------------------------------------------------------------ */
/* Platform administration                                             */
/* ------------------------------------------------------------------ */

export interface SystemHealth {
  overall: "OPERATIONAL" | "DEGRADED" | "OUTAGE";
  checkedAt: string;
  components: Array<{
    id: string;
    name: string;
    status: "OPERATIONAL" | "DEGRADED" | "OUTAGE" | "NOT_CONFIGURED";
    detail: string;
  }>;
}

export interface ProviderIntegration {
  id: string;
  hospitalId: string;
  hospitalName: string;
  vendor: string;
  status: ProviderIntegrationStatus;
  lastSyncAt?: string;
  detail: string;
  demoData: boolean;
}

export interface PlatformUserRow {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  status: "ACTIVE" | "SUSPENDED" | "PENDING";
  createdAt: string;
  hospitalName?: string;
}

/* ------------------------------------------------------------------ */
/* Doctor-side views                                                   */
/* ------------------------------------------------------------------ */

export interface DoctorScheduleSlotTemplate {
  id: string;
  weekday: number; // 0 = Sunday
  start: string; // "09:00"
  end: string; // "17:00"
  durationMinutes: number;
  consultationType: "IN_PERSON" | "VIDEO" | "BOTH";
  capacity: number;
}

/* ------------------------------------------------------------------ */
/* Service-layer primitives                                            */
/* ------------------------------------------------------------------ */

export interface ApiError {
  status: number;
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
}

export type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };
