# MediBridge AI — UI conventions (read before writing any page)

Every page module must follow these rules so the app stays consistent.

## File & export shape

Each page lives at `src/pages/<area>/<Name>Page.tsx` and exports a **named**
function matching the filename, e.g. `export function HomePage()`.
Named exports are required — the router lazy-imports them by name.

## Imports (use these paths, never relative `../../`)

| What | Import from |
| --- | --- |
| Design system | `@/components/ui` (barrel: Button, Card, CardHeader, CardBody, CardFooter, StatCard, Badge, DemoBadge, AppointmentStatusBadge, WaitlistStatusBadge, TrustBadge, VerificationBadge, BookingMethodBadge, IntegrationBadge, FormField, describedBy, Input, Textarea, Select, Checkbox, RadioGroup, Toggle, Alert, EmptyState, ErrorState, Skeleton, SkeletonCard, SkeletonList, Progress, Pagination, Dialog, Tabs, TabPanel, Table) |
| Common blocks | `@/components/common/PageHeader`, `@/components/common/DataState`, `@/components/common/Logo`, `@/components/common/OutcomeBadge`, `@/components/common/Notices` (MedicalDisclaimer, EmergencyGuidanceBanner, DemoNotice) |
| Services | `@/services` (barrel namespaces: authService, patientService, reportService, assessmentService, hospitalService, doctorService, appointmentService, waitlistService, notificationService, consentService, securityService, platformService; plus `ApiRequestError`) |
| Types | `@/types` |
| Utilities | `@/lib/cn`, `@/lib/format` |
| Config | `@/config/env` (EMERGENCY_NUMBER, IS_MOCK, SHOW_DEMO_BADGES) |
| Auth | `@/context/AuthContext` → `useAuth()` returns `{ user, isAuthenticated, login, register, logout, hasRole }` |
| Toasts | `@/context/ToastContext` → `useToast()` returns `{ success, error, info, warning }` |
| Icons | `lucide-react` |
| Forms | `react-hook-form` + `@hookform/resolvers/zod` + `zod` |

## Styling

- Tailwind only. Design tokens: `navy` (typography/darks), `brand` (teal, primary),
  `azure` (blue, secondary), `surface-subtle`/`surface-muted` (backgrounds).
- Cards: `<Card>` component, or `className="card"`. Hover: `card-hover`.
- Headings use `font-display` via CSS already; just use `h1/h2/h3` with
  `text-navy-900` and `font-bold tracking-tight`.
- Page title: always render `<PageHeader title=... description=... actions=... />`
  at the top of dashboard pages.
- Layout container inside dashboard main is already `max-w-6xl` — do not add
  another `container-page`.
- Rounded corners: `rounded-2xl` for cards, `rounded-xl` for controls,
  `rounded-full` for badges/pills.
- Never use inline styles except for dynamic widths (e.g. `style={{ width }}`).

## Async data pattern (mandatory)

```tsx
const [data, setData] = useState<T[] | null>(null);
const [loading, setLoading] = useState(true);
const [error, setError] = useState<unknown>(null);

const load = useCallback(() => { /* setState from a service call */ }, [deps]);
useEffect(() => { load(); }, [load]);

<DataState loading={loading} error={error} data={data} onRetry={load}
           emptyTitle="..." emptyDescription="..." emptyAction={...}>
  {(items) => <>{/* render */}</>}
</DataState>
```

`DataState` handles loading (skeletons), error (with retry), empty, and
success. Always give real empty-state copy and, where useful, an action button.

## Forms

- Use `react-hook-form` with a `zodResolver` schema.
- Wrap each control in `<FormField label htmlFor error>`; set `hasError` on the
  control. Ids must be stable strings like `"email"`, `"symptom-description"`.
- Show server/field errors via `setError("root", { message })` and render
  `formState.errors.root?.message` in an `<Alert tone="danger">`.
- Disable the submit button while `formState.isSubmitting`, and pass
  `loading={formState.isSubmitting}` to `<Button>` to prevent duplicate submits.

## Demonstration data honesty (critical)

- Records with `demoData: true` must render a `<DemoBadge />` or `<DemoNotice />`.
- Never invent hospitals, doctors, ratings, slots, lab values or booking
  confirmations. If the service returns nothing, show an empty state.
- Appointment status must come from the service response only — never set
  `CONFIRMED` optimistically in the UI.
- HealthSecureAI security results must be labelled as demonstration output
  when `security.isDemonstration` is true.

## Accessibility

- Every input has a real `<label>` (FormField does this).
- Icon-only buttons need `aria-label`.
- Status/async regions need `role="status"` or `role="alert"` as appropriate.
- Tables use the `<Table>` component (it handles mobile stacking).
- Dialogs use the `<Dialog>` component (focus trap + Escape handled).
- Never rely on colour alone to convey meaning — pair with text or an icon.

## Formatting

- All dates/times through `@/lib/format`: `formatDate`, `formatDateTime`,
  `formatTime`, `formatLongDate`, `formatRelativeTime`, `formatBytes`,
  `formatDistance`, `formatCurrency`.
- Distances: `formatDistance(hospital.distanceKm)`.

## Voice

- Calm, plain language. No fear-based wording, no guarantees, no claims of
  diagnosis or cure.
- Where health guidance appears, include or reference `MedicalDisclaimer`.
- Emergency guidance uses the `EMERGENCY_NUMBER` env value, never a hardcoded number.
