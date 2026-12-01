import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { RequireAuth } from "./RequireAuth";
import { NotFoundPage, UnauthorizedPage } from "@/pages/errors/ErrorPages";
import { Card, SkeletonList } from "@/components/ui";

/* Public pages */
import { HomePage } from "@/pages/public/HomePage";
import { HowItWorksPage } from "@/pages/public/HowItWorksPage";
import { SignInPage } from "@/pages/auth/SignInPage";
import { SignUpPage } from "@/pages/auth/SignUpPage";
import { HospitalSearchPage } from "@/pages/discovery/HospitalSearchPage";
import { HospitalDetailPage } from "@/pages/discovery/HospitalDetailPage";
import { DoctorSearchPage } from "@/pages/discovery/DoctorSearchPage";
import { DoctorProfilePage } from "@/pages/discovery/DoctorProfilePage";

/* Assessment (code-split: the flow is heavy and not needed on first paint) */
const AssessmentPage = lazy(() =>
  import("@/pages/assessment/AssessmentPage").then((m) => ({ default: m.AssessmentPage })),
);
const AssessmentResultPage = lazy(() =>
  import("@/pages/assessment/AssessmentResultPage").then((m) => ({ default: m.AssessmentResultPage })),
);
const AssessmentsListPage = lazy(() =>
  import("@/pages/patient/AssessmentsListPage").then((m) => ({ default: m.AssessmentsListPage })),
);

/* Patient */
const PatientOverviewPage = lazy(() =>
  import("@/pages/patient/PatientOverviewPage").then((m) => ({ default: m.PatientOverviewPage })),
);
const MedicalReportsPage = lazy(() =>
  import("@/pages/patient/MedicalReportsPage").then((m) => ({ default: m.MedicalReportsPage })),
);
const PatientAppointmentsPage = lazy(() =>
  import("@/pages/patient/PatientAppointmentsPage").then((m) => ({ default: m.PatientAppointmentsPage })),
);
const AppointmentDetailPage = lazy(() =>
  import("@/pages/patient/AppointmentDetailPage").then((m) => ({ default: m.AppointmentDetailPage })),
);
const NotificationsPage = lazy(() =>
  import("@/pages/patient/NotificationsPage").then((m) => ({ default: m.NotificationsPage })),
);
const PatientProfilePage = lazy(() =>
  import("@/pages/patient/PatientProfilePage").then((m) => ({ default: m.PatientProfilePage })),
);
const PrivacyConsentPage = lazy(() =>
  import("@/pages/patient/PrivacyConsentPage").then((m) => ({ default: m.PrivacyConsentPage })),
);
const BookAppointmentPage = lazy(() =>
  import("@/pages/booking/BookAppointmentPage").then((m) => ({ default: m.BookAppointmentPage })),
);

/* Doctor (the doctor's own profile page shares a display name with the public
   doctor profile page, so the lazy binding is aliased below) */
const DoctorOverviewPage = lazy(() =>
  import("@/pages/doctor/DoctorOverviewPage").then((m) => ({ default: m.DoctorOverviewPage })),
);
const DoctorSchedulePage = lazy(() =>
  import("@/pages/doctor/DoctorSchedulePage").then((m) => ({ default: m.DoctorSchedulePage })),
);
const DoctorAppointmentsPage = lazy(() =>
  import("@/pages/doctor/DoctorAppointmentsPage").then((m) => ({ default: m.DoctorAppointmentsPage })),
);
const DoctorPatientsPage = lazy(() =>
  import("@/pages/doctor/DoctorPatientsPage").then((m) => ({ default: m.DoctorPatientsPage })),
);
const DoctorAccountProfilePage = lazy(() =>
  import("@/pages/doctor/DoctorProfilePage").then((m) => ({ default: m.DoctorProfilePage })),
);

/* Hospital administration */
const HospitalAdminOverviewPage = lazy(() =>
  import("@/pages/hospitalAdmin/HospitalAdminOverviewPage").then((m) => ({ default: m.HospitalAdminOverviewPage })),
);
const HospitalProfileAdminPage = lazy(() =>
  import("@/pages/hospitalAdmin/HospitalProfileAdminPage").then((m) => ({ default: m.HospitalProfileAdminPage })),
);
const HospitalDoctorsAdminPage = lazy(() =>
  import("@/pages/hospitalAdmin/HospitalDoctorsAdminPage").then((m) => ({ default: m.HospitalDoctorsAdminPage })),
);
const HospitalAvailabilityPage = lazy(() =>
  import("@/pages/hospitalAdmin/HospitalAvailabilityPage").then((m) => ({ default: m.HospitalAvailabilityPage })),
);
const HospitalAppointmentsPage = lazy(() =>
  import("@/pages/hospitalAdmin/HospitalAppointmentsPage").then((m) => ({ default: m.HospitalAppointmentsPage })),
);
const HospitalWaitlistPage = lazy(() =>
  import("@/pages/hospitalAdmin/HospitalWaitlistPage").then((m) => ({ default: m.HospitalWaitlistPage })),
);
const HospitalReportsPage = lazy(() =>
  import("@/pages/hospitalAdmin/HospitalReportsPage").then((m) => ({ default: m.HospitalReportsPage })),
);

/* Platform administration */
const PlatformOverviewPage = lazy(() =>
  import("@/pages/platformAdmin/PlatformOverviewPage").then((m) => ({ default: m.PlatformOverviewPage })),
);
const PlatformDirectoryPage = lazy(() =>
  import("@/pages/platformAdmin/PlatformDirectoryPage").then((m) => ({ default: m.PlatformDirectoryPage })),
);
const PlatformVerificationPage = lazy(() =>
  import("@/pages/platformAdmin/PlatformVerificationPage").then((m) => ({ default: m.PlatformVerificationPage })),
);
const PlatformIntegrationsPage = lazy(() =>
  import("@/pages/platformAdmin/PlatformIntegrationsPage").then((m) => ({ default: m.PlatformIntegrationsPage })),
);
const PlatformUsersPage = lazy(() =>
  import("@/pages/platformAdmin/PlatformUsersPage").then((m) => ({ default: m.PlatformUsersPage })),
);
const PlatformSecurityPage = lazy(() =>
  import("@/pages/platformAdmin/PlatformSecurityPage").then((m) => ({ default: m.PlatformSecurityPage })),
);
const PlatformHealthPage = lazy(() =>
  import("@/pages/platformAdmin/PlatformHealthPage").then((m) => ({ default: m.PlatformHealthPage })),
);

function RouteFallback() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Card className="p-6">
        <p className="sr-only">Loading page…</p>
        <SkeletonList count={4} />
      </Card>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* ---------------------------------------------------------- */}
        {/* Public                                                     */}
        {/* ---------------------------------------------------------- */}
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/hospitals" element={<HospitalSearchPage />} />
          <Route path="/hospitals/:hospitalId" element={<HospitalDetailPage />} />
          <Route path="/doctors" element={<DoctorSearchPage />} />
          <Route path="/doctors/:doctorId" element={<DoctorProfilePage />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/signup" element={<SignUpPage />} />

          {/* Assessment entry — the emergency screen runs before any step. */}
          <Route
            path="/assessment"
            element={
              <RequireAuth allow={["PATIENT"]}>
                <AssessmentPage />
              </RequireAuth>
            }
          />
        </Route>

        {/* ---------------------------------------------------------- */}
        {/* Authenticated Dashboards                                   */}
        {/* ---------------------------------------------------------- */}

        {/* Patient dashboard */}
        <Route
          path="/patient"
          element={
            <RequireAuth allow={["PATIENT"]}>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<PatientOverviewPage />} />
          <Route path="assessments" element={<AssessmentsListPage />} />
          <Route path="assessments/new" element={<AssessmentPage />} />
          <Route path="assessments/:assessmentId" element={<AssessmentResultPage />} />
          <Route path="reports" element={<MedicalReportsPage />} />
          <Route path="appointments" element={<PatientAppointmentsPage />} />
          <Route path="appointments/book" element={<BookAppointmentPage />} />
          <Route path="appointments/:appointmentId" element={<AppointmentDetailPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="profile" element={<PatientProfilePage />} />
          <Route path="privacy" element={<PrivacyConsentPage />} />
        </Route>

        {/* Doctor workspace */}
        <Route
          path="/doctor"
          element={
            <RequireAuth allow={["DOCTOR"]}>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<DoctorOverviewPage />} />
          <Route path="schedule" element={<DoctorSchedulePage />} />
          <Route path="appointments" element={<DoctorAppointmentsPage />} />
          <Route path="patients" element={<DoctorPatientsPage />} />
          <Route path="profile" element={<DoctorAccountProfilePage />} />
        </Route>

        {/* Hospital administration */}
        <Route
          path="/admin/hospital"
          element={
            <RequireAuth allow={["HOSPITAL_ADMIN"]}>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<HospitalAdminOverviewPage />} />
          <Route path="profile" element={<HospitalProfileAdminPage />} />
          <Route path="doctors" element={<HospitalDoctorsAdminPage />} />
          <Route path="availability" element={<HospitalAvailabilityPage />} />
          <Route path="appointments" element={<HospitalAppointmentsPage />} />
          <Route path="waitlist" element={<HospitalWaitlistPage />} />
          <Route path="reports" element={<HospitalReportsPage />} />
        </Route>

        {/* Hospital administration route alias /hospital-admin */}
        <Route
          path="/hospital-admin/*"
          element={<Navigate to="/admin/hospital" replace />}
        />

        {/* Platform administration */}
        <Route
          path="/admin/platform"
          element={
            <RequireAuth allow={["PLATFORM_ADMIN"]}>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<PlatformOverviewPage />} />
          <Route path="hospitals" element={<PlatformDirectoryPage />} />
          <Route path="verification" element={<PlatformVerificationPage />} />
          <Route path="integrations" element={<PlatformIntegrationsPage />} />
          <Route path="users" element={<PlatformUsersPage />} />
          <Route path="security" element={<PlatformSecurityPage />} />
          <Route path="health" element={<PlatformHealthPage />} />
        </Route>

        {/* Platform admin route alias /admin redirect to /admin/platform */}
        <Route
          path="/admin"
          element={<Navigate to="/admin/platform" replace />}
        />

        {/* Error surfaces */}
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="/404" element={<NotFoundPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

export { Navigate };
