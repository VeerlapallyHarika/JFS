import {
  AlertOctagon,
  BookOpenText,
  CircleHelp,
  Siren,
  Stethoscope,
} from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui";
import type { OutcomeCategory } from "@/types";

type Tone = BadgeProps["tone"];

const OUTCOME_STYLES: Record<
  OutcomeCategory,
  { label: string; tone: Tone; icon: typeof Stethoscope; description: string }
> = {
  SELF_CARE: {
    label: "Self-care information may be appropriate",
    tone: "brand",
    icon: BookOpenText,
    description: "Conservative general information, with clear escalation instructions.",
  },
  CONSULT_DOCTOR: {
    label: "Consult a doctor",
    tone: "azure",
    icon: Stethoscope,
    description: "Professional evaluation may be appropriate.",
  },
  URGENT_EVALUATION: {
    label: "Urgent medical evaluation",
    tone: "amber",
    icon: AlertOctagon,
    description: "Prompt assessment is recommended.",
  },
  EMERGENCY_CARE: {
    label: "Emergency care",
    tone: "red",
    icon: Siren,
    description: "Seek emergency help now.",
  },
  INSUFFICIENT_INFORMATION: {
    label: "More information needed",
    tone: "neutral",
    icon: CircleHelp,
    description: "There is not enough information to recommend a next step safely.",
  },
};

export function getOutcomeMeta(outcome: OutcomeCategory) {
  return OUTCOME_STYLES[outcome];
}

export function OutcomeBadge({ outcome }: { outcome: OutcomeCategory }) {
  const { label, tone, icon: Icon } = OUTCOME_STYLES[outcome];
  return (
    <Badge tone={tone} icon={<Icon className="h-3.5 w-3.5" aria-hidden="true" />}>
      {label}
    </Badge>
  );
}

/**
 * Prominent emergency panel used whenever the outcome is EMERGENCY_CARE.
 * Renders as a live alert so it interrupts screen-reader output.
 */
export function EmergencyOutcomePanel({ guidance }: { guidance: string[] }) {
  return (
    <div
      role="alert"
      className="overflow-hidden rounded-2xl border-2 border-red-500 bg-white shadow-card"
    >
      <div className="flex items-center gap-3 bg-red-600 px-5 py-4 text-white">
        <Siren className="h-6 w-6 shrink-0" aria-hidden="true" />
        <h2 className="text-lg font-bold">Seek emergency care now</h2>
      </div>
      <div className="space-y-4 px-5 py-5">
        <p className="text-sm leading-relaxed text-navy-800">
          This platform cannot assess an emergency. Please call your local emergency number or go
          to the nearest emergency department immediately. Do not wait for an online assessment.
        </p>
        {guidance.length > 0 && (
          <ul className="space-y-2">
            {guidance.map((item, index) => (
              <li key={index} className="flex items-start gap-2 text-sm text-navy-700">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
