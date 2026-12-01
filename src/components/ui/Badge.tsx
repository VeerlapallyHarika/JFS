import type { ReactNode } from "react";
import { BadgeCheck, FlaskConical, ShieldAlert, ShieldCheck, ShieldX, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/cn";
import type {
  AppointmentStatus,
  BookingMethod,
  ProviderIntegrationStatus,
  TrustClassification,
  VerificationStatus,
  WaitlistStatus,
} from "@/types";
import { SHOW_DEMO_BADGES } from "@/config/env";

type Tone = "neutral" | "brand" | "azure" | "amber" | "red" | "navy";

const TONE_CLASSES: Record<Tone, string> = {
  neutral: "border-navy-200 bg-navy-50 text-navy-700",
  brand: "border-brand-200 bg-brand-50 text-brand-800",
  azure: "border-azure-200 bg-azure-50 text-azure-800",
  amber: "border-amber-200 bg-amber-50 text-amber-800",
  red: "border-red-200 bg-red-50 text-red-800",
  navy: "border-navy-300 bg-navy-900 text-white",
};

export interface BadgeProps {
  tone?: Tone;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function Badge({ tone = "neutral", icon, className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

/**
 * Renders a "Demonstration data" badge whenever the flag is set and badges are
 * enabled. Used on every record that is not backed by a verified real-world
 * source, so demo content is never mistaken for live data.
 */
export function DemoBadge({ className }: { className?: string }) {
  if (!SHOW_DEMO_BADGES) return null;
  return (
    <Badge tone="amber" icon={<FlaskConical className="h-3 w-3" aria-hidden="true" />} className={className}>
      Demonstration data
    </Badge>
  );
}

const APPOINTMENT_TONES: Record<AppointmentStatus, { tone: Tone; label: string }> = {
  PENDING: { tone: "amber", label: "Pending" },
  CONFIRMED: { tone: "brand", label: "Confirmed" },
  CANCELLED: { tone: "red", label: "Cancelled" },
  COMPLETED: { tone: "navy", label: "Completed" },
  REJECTED: { tone: "red", label: "Rejected" },
  WAITLISTED: { tone: "azure", label: "Waitlisted" },
};

export function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) {
  const { tone, label } = APPOINTMENT_TONES[status];
  return <Badge tone={tone}>{label}</Badge>;
}

const WAITLIST_TONES: Record<WaitlistStatus, { tone: Tone; label: string }> = {
  WAITING: { tone: "azure", label: "Waiting" },
  OFFERED: { tone: "amber", label: "Opening offered" },
  ACCEPTED: { tone: "brand", label: "Accepted" },
  EXPIRED: { tone: "neutral", label: "Offer expired" },
  CANCELLED: { tone: "red", label: "Left waitlist" },
};

export function WaitlistStatusBadge({ status }: { status: WaitlistStatus }) {
  const { tone, label } = WAITLIST_TONES[status];
  return <Badge tone={tone}>{label}</Badge>;
}

const TRUST_STYLES: Record<
  TrustClassification,
  { tone: Tone; label: string; icon: typeof ShieldCheck }
> = {
  TRUSTED: { tone: "brand", label: "Trusted", icon: ShieldCheck },
  SUSPICIOUS: { tone: "amber", label: "Suspicious", icon: ShieldAlert },
  MALICIOUS: { tone: "red", label: "Malicious", icon: ShieldX },
};

export function TrustBadge({
  classification,
  className,
}: {
  classification: TrustClassification;
  className?: string;
}) {
  const { tone, label, icon: Icon } = TRUST_STYLES[classification];
  return (
    <Badge tone={tone} icon={<Icon className="h-3.5 w-3.5" aria-hidden="true" />} className={className}>
      {label}
    </Badge>
  );
}

const VERIFICATION_STYLES: Record<VerificationStatus, { tone: Tone; label: string }> = {
  VERIFIED_DIRECTORY: { tone: "brand", label: "Verified directory listing" },
  UNVERIFIED: { tone: "amber", label: "Not yet verified" },
  VERIFICATION_PENDING: { tone: "azure", label: "Verification pending" },
  DEMONSTRATION_RECORD: { tone: "amber", label: "Demonstration record" },
};

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const { tone, label } = VERIFICATION_STYLES[status];
  const icon =
    status === "VERIFIED_DIRECTORY" ? (
      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
    ) : (
      <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
    );
  return <Badge tone={tone} icon={icon}>{label}</Badge>;
}

const BOOKING_LABELS: Record<BookingMethod, { tone: Tone; label: string }> = {
  NONE: { tone: "neutral", label: "No online booking" },
  EXTERNAL_OFFICIAL: { tone: "azure", label: "External official booking" },
  PHONE: { tone: "neutral", label: "Booking by phone" },
  LIVE_INTEGRATION: { tone: "brand", label: "Live booking available" },
  DEMONSTRATION: { tone: "amber", label: "Demonstration booking" },
};

export function BookingMethodBadge({ method }: { method: BookingMethod }) {
  const { tone, label } = BOOKING_LABELS[method];
  return <Badge tone={tone}>{label}</Badge>;
}

const INTEGRATION_LABELS: Record<ProviderIntegrationStatus, { tone: Tone; label: string }> = {
  NOT_CONNECTED: { tone: "neutral", label: "Integration not connected" },
  CONNECTED: { tone: "brand", label: "Integration connected" },
  DEGRADED: { tone: "amber", label: "Integration degraded" },
  DEMONSTRATION: { tone: "amber", label: "Demonstration integration" },
};

export function IntegrationBadge({ status }: { status: ProviderIntegrationStatus }) {
  const { tone, label } = INTEGRATION_LABELS[status];
  return <Badge tone={tone}>{label}</Badge>;
}
