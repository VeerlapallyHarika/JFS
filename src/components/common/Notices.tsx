import { FileWarning, Info, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { EMERGENCY_NUMBER } from "@/config/env";
import { cn } from "@/lib/cn";

/**
 * Standing medical disclaimer shown wherever assessment output appears.
 * The platform provides health information, not diagnosis or treatment.
 */
export function MedicalDisclaimer({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border border-navy-200 bg-navy-50 px-4 py-3 text-navy-700",
        className,
      )}
    >
      <Info className="mt-0.5 h-5 w-5 shrink-0 text-navy-500" aria-hidden="true" />
      <p className="text-sm leading-relaxed">
        <strong className="font-semibold">Not a medical diagnosis.</strong> MediBridge AI provides
        health information to help you understand what you are dealing with and what to do next.
        It does not diagnose conditions, guarantee outcomes, or replace a qualified healthcare
        professional. Always seek personal medical advice from a licensed practitioner.
      </p>
    </div>
  );
}

/**
 * Standing emergency guidance shown at the top of the assessment flow,
 * before any input is collected.
 */
export function EmergencyGuidanceBanner({ className }: { className?: string }) {
  return (
    <div
      role="note"
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-red-600" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-red-900">If this is an emergency, stop here.</p>
          <p className="mt-1 text-sm text-red-800">
            Chest pain, severe breathing difficulty, stroke signs, uncontrolled bleeding or loss of
            consciousness need immediate in-person care. Call <strong>{EMERGENCY_NUMBER}</strong>{" "}
            or go to the nearest emergency department — do not complete an online assessment first.
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Inline notice explaining that a surface is backed by demonstration data.
 * Rendered wherever a record could otherwise be mistaken for live information.
 */
export function DemoNotice({
  title = "This view uses demonstration data",
  children,
  className,
}: {
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3",
        className,
      )}
    >
      <FileWarning className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
      <div className="text-sm text-amber-900">
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 leading-relaxed">
          {children ?? (
            <>
              No verified hospital directory or provider integration is connected, so records,
              doctors, slots and bookings shown here are sample content used to demonstrate the
              interface. Nothing here reflects a real hospital, practitioner or appointment.
            </>
          )}
        </p>
        <p className="mt-1.5">
          <Link
            to="/how-it-works"
            className="font-semibold underline underline-offset-2 hover:text-amber-950"
          >
            How data sources and verification work
          </Link>
        </p>
      </div>
    </div>
  );
}
