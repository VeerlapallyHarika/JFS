/**
 * Service layer barrel.
 *
 * UI code should import from `@/services` only. Each module keeps the mock
 * implementation and the Spring Boot HTTP call side by side and selects
 * between them with `VITE_DATA_MODE`, so switching to the real backend is a
 * configuration change rather than a UI rewrite.
 */

export * as authService from "./authService";
export * as patientService from "./patientService";
export * as reportService from "./reportService";
export * as assessmentService from "./assessmentService";
export * as hospitalService from "./hospitalService";
export * as doctorService from "./doctorService";
export * as appointmentService from "./appointmentService";
export * as waitlistService from "./waitlistService";
export * as notificationService from "./notificationService";
export * as consentService from "./consentService";
export * as securityService from "./securityService";
export * as platformService from "./platformService";

export { ApiRequestError, onSessionExpired } from "./http";
export { EMERGENCY_WARNING_SIGNS, SYMPTOM_OPTIONS } from "./mock/clinical";
export { HYDERABAD_LOCALITIES, HOSPITAL_SPECIALTIES } from "./mock/fixtures/hospitals";
export { DOCTOR_SPECIALTIES } from "./mock/fixtures/doctors";
