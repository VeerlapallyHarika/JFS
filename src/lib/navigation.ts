import {
  Activity,
  Bell,
  BookOpenCheck,
  Building2,
  CalendarCheck,
  CalendarClock,
  ClipboardList,
  FileText,
  HeartPulse,
  History,
  Hospital,
  LayoutDashboard,
  Lock,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  UserCog,
  UserRound,
  Users,
  Wifi,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Role } from "@/types";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export interface NavSection {
  label?: string;
  items: NavItem[];
}

/** Navigation is only rendered for the authenticated user's role. */
export const NAV_BY_ROLE: Record<Role, NavSection[]> = {
  PATIENT: [
    {
      items: [
        { label: "Overview", path: "/patient", icon: LayoutDashboard },
        { label: "Health Assessment", path: "/patient/assessments/new", icon: HeartPulse },
      ],
    },
    {
      label: "My health",
      items: [
        { label: "My Assessments", path: "/patient/assessments", icon: BookOpenCheck },
        { label: "Medical Reports", path: "/patient/reports", icon: FileText },
        { label: "Appointments", path: "/patient/appointments", icon: CalendarCheck },
      ],
    },
    {
      label: "Find care",
      items: [
        { label: "Find Hospitals", path: "/hospitals", icon: Hospital },
        { label: "Find Doctors", path: "/doctors", icon: Stethoscope },
      ],
    },
    {
      label: "Account",
      items: [
        { label: "Notifications", path: "/patient/notifications", icon: Bell },
        { label: "My Profile", path: "/patient/profile", icon: UserRound },
        { label: "Privacy and Consent", path: "/patient/privacy", icon: Lock },
      ],
    },
  ],
  DOCTOR: [
    {
      items: [
        { label: "Overview", path: "/doctor", icon: LayoutDashboard },
        { label: "My Schedule", path: "/doctor/schedule", icon: CalendarClock },
        { label: "Appointments", path: "/doctor/appointments", icon: CalendarCheck },
      ],
    },
    {
      label: "Records",
      items: [
        {
          label: "Patient Information Shared With Me",
          path: "/doctor/patients",
          icon: ClipboardList,
        },
      ],
    },
    {
      label: "Account",
      items: [{ label: "Profile", path: "/doctor/profile", icon: UserRound }],
    },
  ],
  HOSPITAL_ADMIN: [
    {
      items: [
        { label: "Overview", path: "/admin/hospital", icon: LayoutDashboard },
        { label: "Hospital Profile", path: "/admin/hospital/profile", icon: Building2 },
        { label: "Doctors", path: "/admin/hospital/doctors", icon: Stethoscope },
        { label: "Availability", path: "/admin/hospital/availability", icon: CalendarClock },
      ],
    },
    {
      label: "Operations",
      items: [
        { label: "Appointments", path: "/admin/hospital/appointments", icon: CalendarCheck },
        { label: "Waitlist", path: "/admin/hospital/waitlist", icon: History },
        { label: "Reports", path: "/admin/hospital/reports", icon: ClipboardList },
      ],
    },
  ],
  PLATFORM_ADMIN: [
    {
      items: [
        { label: "Overview", path: "/admin/platform", icon: LayoutDashboard },
        { label: "Hospital Directory", path: "/admin/platform/hospitals", icon: Hospital },
        {
          label: "Provider Verification",
          path: "/admin/platform/verification",
          icon: ShieldCheck,
        },
        {
          label: "Provider Integrations",
          path: "/admin/platform/integrations",
          icon: Wifi,
        },
      ],
    },
    {
      label: "Governance",
      items: [
        { label: "Users and Roles", path: "/admin/platform/users", icon: Users },
        { label: "Security Events", path: "/admin/platform/security", icon: ShieldAlert },
        { label: "System Health", path: "/admin/platform/health", icon: Activity },
      ],
    },
  ],
};

/** Home path per role, used for redirects and the sidebar brand link. */
export const ROLE_HOME_PATH: Record<Role, string> = {
  PATIENT: "/patient",
  DOCTOR: "/doctor",
  HOSPITAL_ADMIN: "/admin/hospital",
  PLATFORM_ADMIN: "/admin/platform",
};

export const ROLE_LABEL: Record<Role, string> = {
  PATIENT: "Patient",
  DOCTOR: "Doctor",
  HOSPITAL_ADMIN: "Hospital administrator",
  PLATFORM_ADMIN: "Platform administrator",
};

/** Shared navigation for signed-out visitors. */
export const PUBLIC_NAV: NavItem[] = [
  { label: "Home", path: "/", icon: Settings2 },
  { label: "How It Works", path: "/how-it-works", icon: Settings2 },
  { label: "AI Health Assessment", path: "/assessment", icon: HeartPulse },
  { label: "Find Hospitals", path: "/hospitals", icon: Hospital },
  { label: "Find Doctors", path: "/doctors", icon: Stethoscope },
];
