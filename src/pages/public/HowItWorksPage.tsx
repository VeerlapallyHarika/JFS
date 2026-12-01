import { Link } from "react-router-dom";
import {
  ArrowRight,
  ClipboardCheck,
  FileLock2,
  FileText,
  HeartPulse,
  Hospital,
  ListChecks,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { Alert, Button, Card, CardBody, CardHeader } from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { MedicalDisclaimer } from "@/components/common/Notices";
import { EMERGENCY_NUMBER } from "@/config/env";

const STAGES = [
  {
    icon: ClipboardCheck,
    title: "1. Input validation",
    body: "Your answers are checked for completeness and accepted length. Anything missing is recorded as a genuine uncertainty rather than quietly filled in.",
  },
  {
    icon: ShieldCheck,
    title: "2. Security screening",
    body: "The input is screened for unsafe or instruction-like content. Anything suspicious is quarantined and explained to you in plain language, and it never influences the assessment.",
  },
  {
    icon: ScanSearch,
    title: "3. Symptom and report extraction",
    body: "Selected symptoms and any attached report values are read into a structured form. Values extracted from a document are always shown separately from any explanation.",
  },
  {
    icon: ListChecks,
    title: "4. Clinical safety-rule evaluation",
    body: "Reviewed safety rules decide the appropriate next step. These rules are deliberately conservative: unclear information escalates rather than de-escalates.",
  },
  {
    icon: Sparkles,
    title: "5. Assessment explanation",
    body: "You receive a plain-language explanation of the recommendation, the factors behind it, what to watch for, and when to seek further care.",
  },
];

const OUTCOMES = [
  {
    tone: "brand" as const,
    title: "Self-care information may be appropriate",
    body: "Conservative, general health information — only when approved clinical rules support it. Always with clear escalation instructions.",
  },
  {
    tone: "azure" as const,
    title: "Consult a doctor",
    body: "Professional evaluation may be appropriate. You will see why, and you can move straight into hospital discovery.",
  },
  {
    tone: "amber" as const,
    title: "Urgent medical evaluation",
    body: "Prompt assessment is recommended according to the applicable reviewed protocol.",
  },
  {
    tone: "red" as const,
    title: "Emergency care",
    body: "Prominent emergency guidance and local emergency contact information, shown immediately and without any further steps.",
  },
];

export function HowItWorksPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <PageHeader
        title="How MediBridge AI works"
        description="A clear view of what happens to the information you provide, how the recommendation is reached, and what the platform will not do."
      />

      <div className="space-y-10">
        {/* Emergency comes first */}
        <Alert tone="emergency" title="Emergency guidance comes before everything else" assertive>
          <p className="leading-relaxed">
            Before you are asked for any symptom, duration or report, the platform shows emergency
            warning signs. If any of them apply to you, stop and call{" "}
            <strong>{EMERGENCY_NUMBER}</strong> or go to the nearest emergency department — you
            never need to complete a form or upload a document to reach emergency guidance.
          </p>
        </Alert>

        {/* The journey */}
        <section>
          <h2 className="text-xl font-bold tracking-tight text-navy-900">
            What the assessment does
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-navy-600">
            The assessment runs five stages in order. Each stage is shown to you as it happens, so
            you always know what is being done with your information.
          </p>

          <ol className="mt-6 space-y-4">
            {STAGES.map((stage) => (
              <li key={stage.title}>
                <Card>
                  <CardBody className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <stage.icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-navy-900">{stage.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-navy-600">{stage.body}</p>
                    </div>
                  </CardBody>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        {/* Outcomes */}
        <section>
          <h2 className="text-xl font-bold tracking-tight text-navy-900">
            The four possible next steps
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-navy-600">
            Every assessment resolves to exactly one of these categories. When the information is
            insufficient, the platform says so rather than assuming a low level of risk.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {OUTCOMES.map((outcome) => (
              <Card key={outcome.title} className="p-5">
                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    outcome.tone === "brand"
                      ? "border-brand-200 bg-brand-50 text-brand-800"
                      : outcome.tone === "azure"
                        ? "border-azure-200 bg-azure-50 text-azure-800"
                        : outcome.tone === "amber"
                          ? "border-amber-200 bg-amber-50 text-amber-800"
                          : "border-red-200 bg-red-50 text-red-800"
                  }`}
                >
                  {outcome.title}
                </span>
                <p className="mt-3 text-sm leading-relaxed text-navy-600">{outcome.body}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* What it will not do */}
        <section className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="What MediBridge AI does" icon={<HeartPulse className="h-5 w-5" aria-hidden="true" />} />
            <CardBody>
              <ul className="space-y-3">
                {[
                  "Helps you understand health information you already have",
                  "Shows the factors behind a recommended next step",
                  "Names the uncertainties and missing information honestly",
                  "Points you to appropriate care and lets you search for it",
                  "Keeps your reports and consent under your control",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-navy-700">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="What MediBridge AI will not do"
              icon={<ShieldAlert className="h-5 w-5 text-red-600" aria-hidden="true" />}
            />
            <CardBody>
              <ul className="space-y-3">
                {[
                  "It does not provide a diagnosis or claim to rule out serious illness",
                  "It does not guarantee a cure or a specific outcome",
                  "It does not invent laboratory values, reference ranges or report findings",
                  "It does not present fabricated confidence scores or model reasoning",
                  "It does not replace a qualified healthcare professional",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-navy-700">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </section>

        {/* Security */}
        <section>
          <h2 className="text-xl font-bold tracking-tight text-navy-900">HealthSecureAI</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-navy-600">
            Security is part of the clinical pathway rather than an extra layer around it. You can
            see exactly what the security service checked and why.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              {
                icon: FileLock2,
                title: "Validated and screened",
                body: "Input validation and security screening run before any processing. Blocked or quarantined input is explained in human-readable terms.",
              },
              {
                icon: UserRound,
                title: "Trust classification",
                body: "Input is classified as Trusted, Suspicious or Malicious. In this demonstration build these labels are generated locally and clearly marked as such.",
              },
              {
                icon: FileText,
                title: "Audit history",
                body: "Assessment audit events are retained so you can review what happened to your own records, when you are authorised to see them.",
              },
            ].map((item) => (
              <Card key={item.title} className="p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-navy-900">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-navy-600">{item.body}</p>
              </Card>
            ))}
          </div>

          <div className="mt-4">
            <Alert tone="info" title="Security is not proof of medical correctness">
              A clean security result means the input was processed safely. It says nothing about
              whether a medical conclusion is right — that depends on the information you provided
              and the approved safety rules applied to it.
            </Alert>
          </div>
        </section>

        {/* Care navigation */}
        <section>
          <h2 className="text-xl font-bold tracking-tight text-navy-900">
            From recommendation to care
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-navy-600">
            When professional evaluation is appropriate, the assessment links directly into hospital
            and doctor discovery for Hyderabad and nearby areas.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              {
                icon: Hospital,
                title: "Search the directory",
                body: "Filter by specialty, locality, hospital type and booking method across Secunderabad, Begumpet, Ameerpet, Kukatpally, Gachibowli, Madhapur, Banjara Hills, Jubilee Hills and Hitech City.",
              },
              {
                icon: Stethoscope,
                title: "Check the source",
                body: "Each listing shows its data source, verification status and last-verified timestamp, so you can judge how much to rely on it.",
              },
              {
                icon: HeartPulse,
                title: "Book or join a waitlist",
                body: "Book when a genuine slot is available, or join a waitlist and be notified if an opening appears.",
              },
            ].map((item) => (
              <Card key={item.title} className="p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-navy-900">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-navy-600">{item.body}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* CTA */}
        <Card className="bg-surface-subtle">
          <CardBody className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-navy-900">Ready to begin?</h2>
              <p className="mt-1 text-sm text-navy-600">
                Start with the emergency screen, then describe how you feel.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link to="/assessment">
                <Button iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                  Start Health Assessment
                </Button>
              </Link>
              <Link to="/hospitals">
                <Button variant="outline">Find Hospitals</Button>
              </Link>
            </div>
          </CardBody>
        </Card>

        <MedicalDisclaimer />
      </div>
    </div>
  );
}
