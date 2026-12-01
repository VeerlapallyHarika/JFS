# Backend Integration Notes

Target backend: **Java 21 / Spring Boot 3.x + MySQL 8**, JWT-secured REST under `/api/v1`.

This frontend does **not** replace the backend. It reaches it through the service layer in
`src/services/*`; every service function branches on `IS_MOCK` (`src/config/env.ts`) and, when
`VITE_DATA_MODE=api`, issues plain `fetch` calls via `src/services/http.ts`.

```bash
# .env.local
VITE_DATA_MODE=api
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

No other code change is required to switch modes.

---

## 1. HTTP conventions

- Base path: `${VITE_API_BASE_URL}` (default `/api/v1`).
- All requests except `POST /auth/login` and `POST /auth/register` send
  `Authorization: Bearer <accessToken>`.
- JSON bodies by default; `POST /reports` sends `multipart/form-data`.
- Errors: non-2xx with `{ "status": 409, "code": "SLOT_UNAVAILABLE", "message": "…" }`.
  The `code` field is what the UI branches on (`SLOT_UNAVAILABLE`, `INVALID_STATUS`,
  `UNAUTHENTICATED`, `VALIDATION_ERROR`).
- 401 responses clear the stored session and route to sign-in.
- `http.ts` maps `message` to a user-facing string; keep messages actionable and non-technical.

---

## 2. Endpoint map

Endpoints below are exactly what the frontend calls today.

### Auth — `authService.ts`

| Method | Path | Request → Response |
| --- | --- | --- |
| POST | `/auth/login` | `{ email, password }` → `AuthSession` |
| POST | `/auth/register` | `RegisterInput` → `AuthSession` |
| GET | `/patients/me` | → `User` (session bootstrap; also used for non-patient roles) |

`AuthSession = { accessToken, refreshToken?, user: User }`. The token is stored in
`localStorage` for this prototype — **replace with an httpOnly cookie or short-lived token +
refresh rotation before production.**

Roles: `PATIENT | DOCTOR | HOSPITAL_ADMIN | PLATFORM_ADMIN`. The backend must enforce
role-based access; the frontend only filters navigation.

### Patient profile — `patientService.ts`

| Method | Path | Request → Response |
| --- | --- | --- |
| GET | `/patients/me` | → `PatientProfile` |
| PUT | `/patients/me` | `Partial<PatientProfile>` → `PatientProfile` |

### Reports — `reportService.ts`

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/reports` | `multipart/form-data`: `file` (PDF/JPG/PNG), `consent: "true"`. Validate size/type server-side; return `400 VALIDATION_ERROR` for anything else. |
| GET | `/reports` | → `MedicalReport[]` for the caller |
| GET | `/reports/{id}` | → `MedicalReport` |
| DELETE | `/reports/{id}` | → `204` |
| POST | `/reports/{id}/share` | `{ hospitalId }` → `MedicalReport` (consent-gated) |
| POST | `/reports/{id}/unshare` | → `MedicalReport` |

`MedicalReport` must keep **extraction separate from interpretation**:
`extraction: { status, pages?, characters?, warnings[] }` (what was read from the file) and
`aiSummary` (the generated summary). Never populate lab values or reference ranges that were
not actually extracted — omit the field instead.

### Assessments — `assessmentService.ts`

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/assessments` | `{ input, emergencySignIds }` → `Assessment` |
| GET | `/assessments` | → `Assessment[]` for the caller |
| GET | `/assessments/{id}` | → `Assessment` |

**Safety contract the backend must preserve:**

1. If `emergencySignIds` contains a recognised warning sign, respond immediately with
   `result.outcome = "EMERGENCY_CARE"`, all `stages[].status = "SKIPPED"`, and
   `appliedRuleIds = ["EMERGENCY-SCREEN-001"]`. Do not run the remaining stages.
2. `outcome` ∈ `LOW_RISK | MONITOR | SEEK_CARE_SOON | EMERGENCY_CARE | INSUFFICIENT_INFORMATION`.
3. Never return `LOW_RISK` when inputs are missing/ambiguous — use
   `INSUFFICIENT_INFORMATION` with populated `uncertainties`.
4. `result.isDiagnosis` must always be `false`. No cure claims.
5. Do not fabricate `rationale` or a confidence score. `rationale[]` must trace to real
   applied rules (`appliedRuleIds`); `findings[].source` ∈
   `PATIENT_INPUT | EXTRACTED_REPORT | SAFETY_RULE | CONTEXT`.
6. `stages[]`: `EMERGENCY_SCREEN | INPUT_VALIDATION | REPORT_EXTRACTION | SAFETY_RULES |
   OUTCOME`, each `PENDING | RUNNING | COMPLETE | SKIPPED | FAILED`.
7. If the input was created from demo fixtures, set `demoData: true` so the UI can label it.

### Hospitals — `hospitalService.ts`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/hospitals` | query: `q, specialty, locality, type, bookingMethod, distanceKm, lat, lng, page, pageSize` → `Paginated<Hospital>` |
| GET | `/hospitals/{id}` | → `Hospital` |
| GET | `/hospitals/localities` | → `string[]` |
| GET | `/hospitals/specialties` | → `string[]` |

`Hospital` requires provenance fields the detail page renders verbatim:
`dataSource`, `verificationStatus` (`VERIFIED | UNVERIFIED | DEMONSTRATION_RECORD | DISPUTED`),
`lastVerifiedAt`, `demoData`, `providerIntegrationStatus`, `bookingMethod`
(`INSTANT_CONFIRMATION | PROVIDER_CONFIRMATION | WAITLIST_ONLY | EXTERNAL_REDIRECT`).

Seed data must be fictional for this demo (`demoData: true`,
`verificationStatus: "DEMONSTRATION_RECORD"`). Real hospital data requires an authorised
source with recorded provenance — never invent a record.

### Doctors & slots — `doctorService.ts`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/doctors` | query: `q, specialty, locality, hospitalId, gender, languages, page, pageSize` → `Paginated<Doctor>` |
| GET | `/doctors/{id}` | → `Doctor` |
| GET | `/doctors/{id}/slots` | query: `date` → `DoctorSlot[]` |
| GET | `/hospitals/{id}/doctors` | → `Doctor[]` |

`DoctorSlot = { id, doctorId, start, end, available, source, reason? }`.
`available: false` slots must be returned (with `reason`, e.g. `"Booked"`) so the UI can show
why a time is unavailable rather than hiding it.

### Appointments — `appointmentService.ts`

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/appointments` | `CreateAppointmentRequest` → `Appointment` |
| GET | `/appointments` | admin/doctor scope: `hospitalId?, status?, date?, scope?` → `Paginated<Appointment>` |
| GET | `/appointments/me` | `filter?: upcoming \| past` → `Appointment[]` |
| GET | `/appointments/{id}` | → `Appointment` |
| POST | `/appointments/{id}/cancel` | `{ reason }` → `Appointment` |
| POST | `/appointments/{id}/reschedule` | `{ slotId }` → `Appointment` |

**Confirmation contract:** the `status` in the response is the only status the UI renders on
the confirmation screen.

- Slot already taken → `409 { code: "SLOT_UNAVAILABLE" }`. The UI sends the patient back to
  slot selection and never fakes a success.
- Create a unique constraint on `(doctor_id, slot_id)` for active statuses to make duplicate
  submissions impossible server-side.
- Statuses: `PENDING | CONFIRMED | CANCELLED | COMPLETED | REJECTED | WAITLISTED`.
- Only return `CONFIRMED` when the provider integration actually confirmed; otherwise
  `PENDING` plus a human-readable `note`.
- `confirmationReference` should be set only when a real provider reference exists.

### Waitlist — `waitlistService.ts`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/waitlist/me` | → `WaitlistEntry[]` |
| POST | `/waitlist` | `CreateWaitlistRequest` → `WaitlistEntry` (`WAITING`) |
| DELETE | `/waitlist/{id}` | → `204` |

### Notifications — `notificationService.ts`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/notifications/me` | → `AppNotification[]` |
| POST | `/notifications/{id}/read` | → `204` |
| POST | `/notifications/me/read-all` | → `204` |
| GET | `/notifications/preferences` | → `NotificationPreferences` |
| PUT | `/notifications/preferences` | `NotificationPreferences` → `NotificationPreferences` |

`channels[].status ∈ QUEUED | SENT | FAILED | DELIVERED`. The UI explicitly states that
"Queued" ≠ delivered — never report `DELIVERED` until the provider confirms.

### Consent — `consentService.ts`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/consents` | → `ConsentRecord[]` |
| POST | `/consents` | `{ type, granted }` → `ConsentRecord` |

Report sharing must be rejected with `403` unless a valid grant for that `type` exists.

### Security audit — `securityService.ts`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/security/events` | → `SecurityEvent[]` |
| GET | `/security/audit/assessments` | → `SecurityEvent[]` (assessment audit trail) |

Validation/screening status and trust labels (`TRUSTED | SUSPICIOUS | MALICIOUS`) come from
these records. Sanitised alert text only — no raw attacker payloads in the UI.

### Platform admin — `platformService.ts`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/admin/system-health` | → `SystemHealth` |
| GET | `/admin/integrations` | → `ProviderIntegration[]` |
| GET | `/admin/users` | → `PlatformUserRow[]` |
| PATCH | `/admin/users/{id}/role` | `{ role }` → `PlatformUserRow` |
| PATCH | `/admin/hospitals/{id}/verification` | `{ verificationStatus }` → `Hospital` |
| PATCH | `/admin/hospitals/{id}/demo-label` | `{ demoData }` → `Hospital` |
| GET | `/admin/hospitals/{id}/doctors` | → `Doctor[]` |

All `/admin/**` routes require `PLATFORM_ADMIN` server-side.

---

## 3. Type contract

Every request/response DTO is declared in **`src/types/index.ts`** — treat it as the shared
contract. When the backend changes a shape, update the type first, then run
`npx tsc -b --noEmit`; the compiler will point at every affected call site.

---

## 4. Spring Boot sketch

```java
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class AppointmentController {
    private final AppointmentService appointments;

    @PostMapping("/appointments")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<AppointmentDto> create(@Valid @RequestBody CreateAppointmentRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(appointments.create(req));
    }
}
```

- **Security:** `SecurityFilterChain` with stateless sessions, CORS restricted to the frontend
  origin, `BCryptPasswordEncoder`, JWT issued with role + user id claims.
- **Validation:** Bean Validation (`@NotBlank`, `@Email`, `@Size`) → return
  `400 VALIDATION_ERROR` with field messages so the forms can display them inline.
- **Domain exceptions:** map `SlotUnavailableException → 409 SLOT_UNAVAILABLE`,
  `InvalidStatusException → 409 INVALID_STATUS`, `AccessDeniedException → 403`.
- **Pagination:** return `{ items, page, pageSize, total, totalPages }` (`Paginated<T>`).

---

## 5. MySQL schema guidance

Suggested tables (ids are strings in the frontend — use `CHAR(36)` UUIDs or map numeric ids
to strings in the DTO):

```
users(id, email UNIQUE, password_hash, full_name, role, status, phone, created_at)
patient_profiles(user_id PK/FK, dob, gender, blood_group, city, emergency_contact, allergies)
hospitals(id, name, specialty_focus, locality, address, city, latitude, longitude,
          phone, website, type, booking_method, provider_integration_status,
          data_source, verification_status, last_verified_at, demo_data, rating, review_count)
doctors(id, hospital_id FK, name, specialty, qualifications, experience_years,
        languages, gender, consultation_fee, profile_image_url, bio, demo_data)
doctor_slots(id, doctor_id FK, start_time, end_time, available, reason,
             UNIQUE(doctor_id, start_time))
appointments(id, reference UNIQUE, patient_id FK, hospital_id FK, doctor_id FK NULL,
             slot_id FK NULL, specialty, consultation_type, start_time, end_time,
             status, booking_channel, confirmation_reference, reason, patient_notes,
             cancellation_reason, created_at, updated_at, demo_data)
waitlist_entries(id, patient_id FK, hospital_id FK, doctor_id FK NULL, specialty,
                 preferred_date, preferred_time_band, status, position, created_at)
assessments(id, patient_id FK, status, input_json, stages_json, security_json,
            result_json, demo_data, created_at)          -- JSON columns for nested payloads
medical_reports(id, patient_id FK, filename, mime_type, size_bytes, storage_key,
                extraction_json, ai_summary, consent_granted, created_at)
report_shares(report_id FK, hospital_id FK, granted_at, PRIMARY KEY(report_id, hospital_id))
consents(id, patient_id FK, type, granted, recorded_at)
notifications(id, user_id FK, category, title, body, link_to, read_flag, created_at)
notification_channels(notification_id FK, channel, status, updated_at)
security_events(id, user_id FK, category, severity, title, detail, trust_label,
                assessment_id FK NULL, created_at)
provider_integrations(id, hospital_id FK, vendor_name, status, last_sync_at, notes)
```

Recommended indexes: `appointments(patient_id, start_time)`,
`appointments(doctor_id, start_time)`, `doctor_slots(doctor_id, start_time)`,
`hospitals(locality)`, `hospitals(specialty_focus)`, `notifications(user_id, read_flag)`,
`assessments(patient_id, created_at)`, `security_events(created_at)`.

Store `input_json` / `result_json` as `JSON` (or `LONGTEXT` with validation) so the nested
assessment structure round-trips without lossy column mapping.

---

## 6. Frontend work required at switch-over

Already done:

- [x] Single service layer with `IS_MOCK` branches.
- [x] Shared DTOs in `src/types/index.ts`.
- [x] Auth header + 401 handling in `src/services/http.ts`.
- [x] Error `code` handling for slot conflicts and invalid status transitions.
- [x] `.env.example` with `VITE_DATA_MODE` / `VITE_API_BASE_URL`.

To verify once the backend is up:

- [ ] Set `VITE_DATA_MODE=api` and walk every flow end-to-end.
- [ ] Confirm CORS origin + TLS.
- [ ] Replace `localStorage` token storage with the chosen cookie/refresh strategy.
- [ ] Confirm server-side pagination matches the `Paginated<T>` shape.
- [ ] Confirm every demo-seeded record is either absent or still labelled `demoData: true`.
