# MediBridge AI

A healthcare web application combining **HealthSecureAI** (zero-trust health AI: symptom
assessment, medical report analysis, explainable outputs) and **MediSlot** (Hyderabad hospital
discovery, doctor search, appointment booking, waitlist, notifications).

Built with **React 18 + TypeScript + Vite 6 + Tailwind CSS 3**.

> **Demonstration only.** This application does not provide medical diagnoses, does not claim
> cures, and never fabricates hospitals, doctors, time slots, bookings, or laboratory values.
> Every seeded record is fictional and labelled `DEMONSTRATION_RECORD`. Always seek professional
> medical advice; in an emergency call your local emergency number (default `108`, configurable
> via `VITE_EMERGENCY_NUMBER`).

---

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
```

Other commands:

```bash
npm run build      # type-check + production bundle
npm run preview    # serve the production bundle
npm run typecheck  # tsc -b --noEmit
```

The app runs entirely client-side by default (mock data mode), so no backend is required to
explore it.

---

## Data mode (mock vs. real backend)

The frontend talks to a single service layer (`src/services/*`). Each service exposes the same
function signatures and switches internally on `IS_MOCK` from `src/config/env.ts`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_DATA_MODE` | `mock` | `mock` = in-memory demo data. `api` = HTTP calls to the Spring Boot backend. |
| `VITE_API_BASE_URL` | `/api/v1` | Base URL used when `VITE_DATA_MODE=api`. |
| `VITE_EMERGENCY_NUMBER` | `108` | Emergency number shown in safety banners. |
| `VITE_APP_ENV` | `development` | Informational label surfaced in the UI. |

Copy `.env.example` to `.env.local` and change `VITE_DATA_MODE=api` to point at the backend —
no code changes are required. **No secrets belong in frontend env vars**; tokens are short-lived
JWTs issued by the backend.

---

## Demo accounts

All demo accounts use the password **`Demo@1234`**.

| Role | Email | Dashboard |
| --- | --- | --- |
| Patient | `asha.reddy@example.com` | `/patient` |
| Doctor | `ananya.rao@example.com` | `/doctor` |
| Hospital admin | `ramesh.kumar@example.com` | `/hospital-admin` |
| Platform admin | `priya.nair@example.com` | `/platform-admin` |

Sign in at `/signin`, or use **Create Account** at `/signup` to register a new patient.

---

## Project structure

```
src/
  config/env.ts          # env parsing, IS_MOCK switch
  types/index.ts         # shared domain models (requests + responses)
  lib/                   # cn(), formatters, session/token storage, nav builders
  services/
    http.ts              # fetch wrapper: auth header, error mapping
    *Service.ts          # one module per bounded context (mock + HTTP side-by-side)
    index.ts             # barrel re-export
    mock/
      db.ts              # mutable in-memory store + delay()
      clinical.ts        # assessment rule engine (safety-critical)
      fixtures/          # fictional hospitals, doctors, users
  context/               # AuthContext, ToastContext
  components/
    ui/                  # design system: Button, Card, Badge, Form, Table, Dialog…
    common/              # Logo, PageHeader, notices, DataState, OutcomeBadge
    layout/              # PublicLayout, DashboardLayout (role-filtered nav)
  routes/                # RequireAuth + route table (lazy-loaded pages)
  pages/                 # public / auth / assessment / discovery / booking /
                         # patient / doctor / hospitalAdmin / platformAdmin / errors
docs/
  UI_CONVENTIONS.md      # page-authoring contract
  BACKEND_INTEGRATION.md # Spring Boot endpoint + schema mapping
```

---

## Feature map

**Public** — Home, How It Works, AI Health Assessment, Find Hospitals, Find Doctors,
Sign In, Create Account.

**Patient** — overview, assessments (multi-step with emergency screening first), assessment
results with outcome categories, medical reports (PDF/JPG/PNG upload with validation,
extraction shown separately from the AI summary), appointments (7-step booking, statuses
Pending/Confirmed/Cancelled/Completed/Rejected/Waitlisted), appointment detail with
cancel/reschedule, notifications, profile, privacy & consent.

**Doctor** — overview, schedule, appointments, patients, account profile.

**Hospital admin** — overview, appointments, doctors, availability, waitlist, reports, profile.

**Platform admin** — overview, directory, users, verification, integrations, security, health.

### Safety rules honoured by the assessment flow

1. Emergency signs are checked **before** any upload or questionnaire.
2. Processing shows five stages and never invents reasoning or confidence scores.
3. Four outcome categories plus `INSUFFICIENT_INFORMATION`; low risk is never assumed when the
   input is uncertain.
4. No diagnosis or cure is ever claimed — results are screening information only.

### Booking honesty rules

- The confirmation screen renders **only** the status returned by the backend response.
- Duplicate submissions are blocked while a request is in flight.
- A slot that disappears mid-flow returns a `SLOT_UNAVAILABLE` error and sends the patient back
  to pick another time — the UI never silently "succeeds".

---

## Backend integration

The target backend is **Java 21 / Spring Boot + MySQL** — this repository does not replace it.
`docs/BACKEND_INTEGRATION.md` documents the expected `/api/v1/**` endpoints, DTO shapes,
JWT/Security configuration, and MySQL schema guidance, mapped file-by-file to the service layer.

---

## Accessibility & design

- Visible focus rings, keyboard-navigable navigation, `aria-live` status regions.
- Deep navy typography, teal + blue accents, white/off-white surfaces, soft shadows.
- Responsive from 320px up; tables collapse to cards on small screens.
- All loading / empty / error states go through the shared `DataState` component.
