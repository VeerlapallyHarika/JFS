import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  CircleHelp,
  FileSearch,
  Hospital,
  Info,
  ListChecks,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorState,
  SkeletonList,
  TrustBadge,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { MedicalDisclaimer, DemoNotice } from "@/components/common/Notices";
import { EmergencyOutcomePanel, getOutcomeMeta } from "@/components/common/OutcomeBadge";
import { assessmentService } from "@/services";
import type { Assessment, Finding, OutcomeCategory } from "@/types";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";

const OUTCOME_TONES: Record<OutcomeCategory, string> = {
  SELF_CARE: "border-brand-300 bg-brand-50",
  CONSULT_DOCTOR: "border-azure-300 bg-azure-50",
  URGENT_EVALUATION: "border-amber-300 bg-amber-50",
  EMERGENCY_CARE: "border-red-300 bg-red-50",
  INSUFFICIENT_INFORMATION: "border-navy-200 bg-navy-50",
};

const SOURCE_LABELS: Record<Finding["source"], string> = {
  PATIENT_INPUT: "You reported this",
  REPORT_EXTRACTION: "From your uploaded report",
  SAFETY_RULE: "Clinical safety rule",
  CONTEXT: "Additional context",
};

export function AssessmentResultPage() {
  const { assessmentId = "" } = useParams();
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    assessmentService
      .getAssessment(assessmentId)
      .then((data) => {
        if (!cancelled) setAssessment(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [assessmentId]);

  useEffect(() => load(), [load]);

  if (loading) {
    return (
      <div className="max-w-3xl">
        <SkeletonList count={5} />
      </div>
    );
  }

  if (error || !assessment) {
    return (
      <div className="max-w-3xl">
        <ErrorState
          title="We could not load this assessment"
          description={error instanceof Error ? error.message : "The assessment could not be found."}
          onRetry={load}
        />
      </div>
    );
  }

  const result = assessment.result;

  if (!result) {
    return (
      <div className="max-w-3xl">
        <ErrorState
          title="This assessment has no result yet"
          description="It may not have finished processing. Return to your assessments list and try again."
        />
      </div>
    );
  }

  const meta = getOutcomeMeta(result.outcome);
  const allowsDiscovery = assessmentService.OUTCOMES_ALLOWING_DISCOVERY.has(result.outcome);

  return (
    <div className="max-w-3xl">
      <Link
        to="/patient/assessments"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to my assessments
      </Link>

      <PageHeader
        title="Your assessment result"
        description={`Completed ${formatDateTime(assessment.createdAt)}`}
      />

      {/* Emergency outcome gets the most prominent treatment. */}
      {result.outcome === "EMERGENCY_CARE" ? (
        <div className="space-y-6">
          <EmergencyOutcomePanel guidance={result.escalationGuidance} />
          <MedicalDisclaimer />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Headline */}
          <div className={cn("overflow-hidden rounded-2xl border", OUTCOME_TONES[result.outcome])}>
            <div className="border-b border-navy-100/60 px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                Recommended next step
              </p>
              <h2 className="mt-1.5 text-xl font-bold tracking-tight text-navy-900">{result.headline}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tone={result.outcome === "SELF_CARE" ? "brand" : result.outcome === "URGENT_EVALUATION" ? "amber" : result.outcome === "INSUFFICIENT_INFORMATION" ? "neutral" : "azure"}>
                  <meta.icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {meta.label}
                </Badge>
                <Badge tone="neutral">Not a diagnosis</Badge>
              </div>
            </div>
            <div className="bg-white px-5 py-4">
              <p className="text-sm leading-relaxed text-navy-800">{result.summary}</p>
            </div>
          </div>

          {/* Report data provenance */}
          {assessment.demoData && <DemoNotice title="This assessment ran on demonstration services" />}

          {/* Factors */}
          {result.rationale.length > 0 && (
            <Card>
              <CardHeader
                title="What shaped this recommendation"
                description="The factors the safety rules weighed, in plain language."
                icon={<ListChecks className="h-5 w-5" aria-hidden="true" />}
              />
              <CardBody>
                <ul className="space-y-4">
                  {result.rationale.map((item) => (
                    <li key={item.id} className="flex items-start gap-3">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold text-navy-900">{item.factor}</p>
                        <p className="mt-0.5 text-sm leading-relaxed text-navy-600">{item.contribution}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                {result.appliedRuleIds.length > 0 && (
                  <p className="mt-4 border-t border-navy-100 pt-3 text-xs text-navy-500">
                    Applied safety rules: {result.appliedRuleIds.join(", ")}
                  </p>
                )}
              </CardBody>
            </Card>
          )}

          {/* Findings */}
          <Card>
            <CardHeader
              title="What was reported and found"
              description="Values from a report are shown exactly as extracted — never invented."
              icon={<FileSearch className="h-5 w-5" aria-hidden="true" />}
            />
            <CardBody>
              {result.findings.length === 0 ? (
                <p className="text-sm text-navy-600">No structured findings were recorded.</p>
              ) : (
                <ul className="divide-y divide-navy-100">
                  {result.findings.map((finding) => (
                    <li key={finding.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-navy-900">{finding.label}</p>
                        <Badge tone="neutral">{SOURCE_LABELS[finding.source]}</Badge>
                      </div>
                      {finding.value && (
                        <p className="mt-1 text-sm text-navy-800">
                          {finding.value}
                          {finding.unit ? ` ${finding.unit}` : ""}
                          {finding.referenceRange && (
                            <span className="ml-2 text-xs text-navy-500">
                              Reference range: {finding.referenceRange}
                            </span>
                          )}
                        </p>
                      )}
                      {finding.note && (
                        <p className="mt-1 text-sm leading-relaxed text-navy-600">{finding.note}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          {/* Uncertainties */}
          {result.uncertainties.length > 0 && (
            <Card>
              <CardHeader
                title="Important uncertainties"
                description="What this assessment could not determine, and why that matters."
                icon={<CircleHelp className="h-5 w-5" aria-hidden="true" />}
              />
              <CardBody>
                <ul className="space-y-4">
                  {result.uncertainties.map((uncertainty) => (
                    <li
                      key={uncertainty.id}
                      className={cn(
                        "rounded-xl border p-4",
                        uncertainty.severity === "HIGH"
                          ? "border-amber-300 bg-amber-50"
                          : uncertainty.severity === "MODERATE"
                            ? "border-navy-200 bg-navy-50"
                            : "border-navy-100 bg-white",
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <TriangleAlert
                          className={cn(
                            "h-4 w-4 shrink-0",
                            uncertainty.severity === "HIGH" ? "text-amber-700" : "text-navy-500",
                          )}
                          aria-hidden="true"
                        />
                        <p className="text-sm font-semibold text-navy-900">{uncertainty.label}</p>
                        <Badge tone="neutral" className="ml-auto">
                          {uncertainty.severity.toLowerCase()} uncertainty
                        </Badge>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-navy-700">{uncertainty.explanation}</p>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          )}

          {/* Warning signs */}
          <Card>
            <CardHeader
              title="Warning signs to watch for"
              description="Seek urgent care if any of these appear or worsen."
              icon={<AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />}
            />
            <CardBody>
              {result.warningSigns.length > 0 ? (
                <ul className="space-y-2">
                  {result.warningSigns.map((sign) => (
                    <li key={sign.id} className="flex items-start gap-2 text-sm text-navy-700">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
                      <span>
                        <strong className="font-semibold text-navy-900">{sign.label}.</strong> {sign.description}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm leading-relaxed text-navy-700">
                  The general warning signs below still apply. Seek urgent care for severe or
                  rapidly worsening symptoms, chest pain, breathing difficulty, stroke signs,
                  uncontrolled bleeding or loss of consciousness.
                </p>
              )}
              <Alert tone="danger" title="Emergency guidance" className="mt-4">
                <p className="leading-relaxed">
                  If you think this is an emergency, stop reading and call your local emergency
                  number or go to the nearest emergency department now.
                </p>
              </Alert>
            </CardBody>
          </Card>

          {/* Escalation guidance */}
          <Card>
            <CardHeader
              title="When to seek further medical care"
              icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
            />
            <CardBody>
              <ul className="space-y-3">
                {result.escalationGuidance.map((guidance, index) => (
                  <li key={index} className="flex items-start gap-3 text-sm text-navy-800">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
                    {guidance}
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>

          {/* Discovery CTA */}
          {allowsDiscovery && (
            <Card className="bg-surface-subtle">
              <CardBody className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-base font-bold text-navy-900">
                    Find appropriate care nearby
                  </h3>
                  <p className="mt-1 max-w-md text-sm leading-relaxed text-navy-600">
                    Search hospitals and doctors across Hyderabad by specialty, locality or booking
                    method.
                  </p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Link to="/hospitals">
                    <Button iconLeft={<Hospital className="h-4 w-4" aria-hidden="true" />}>
                      Find hospitals
                    </Button>
                  </Link>
                  <Link to="/doctors">
                    <Button variant="outline" iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                      Find doctors
                    </Button>
                  </Link>
                </div>
              </CardBody>
            </Card>
          )}

          <MedicalDisclaimer />

          {/* Security panel */}
          <Card>
            <CardHeader
              title="HealthSecureAI processing details"
              description="What the security service checked for this assessment."
              icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
            />
            <CardBody className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-navy-100 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Input validation</p>
                  <p className="mt-1.5 text-sm font-medium text-navy-900">
                    {assessment.security.inputValidation === "PASSED" ? "Passed" : "Failed"}
                  </p>
                </div>
                <div className="rounded-xl border border-navy-100 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Security screening</p>
                  <p className="mt-1.5 text-sm font-medium text-navy-900">
                    {assessment.security.securityScreening === "PASSED"
                      ? "Passed"
                      : assessment.security.securityScreening === "FLAGGED"
                        ? "Flagged"
                        : "Blocked"}
                  </p>
                </div>
                <div className="rounded-xl border border-navy-100 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Trust classification</p>
                  <p className="mt-1.5">
                    <TrustBadge classification={assessment.security.trustClassification} />
                  </p>
                </div>
              </div>

              {assessment.security.isDemonstration && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  These security results were produced by the bundled demonstration service, not a
                  deployed security backend. They are labelled as such throughout the application.
                </p>
              )}

              {assessment.security.alerts.length > 0 ? (
                <ul className="space-y-2">
                  {assessment.security.alerts.map((alert) => (
                    <li
                      key={alert.id}
                      className={cn(
                        "rounded-xl border px-4 py-3 text-sm",
                        alert.severity === "BLOCKING"
                          ? "border-red-200 bg-red-50 text-red-900"
                          : alert.severity === "WARNING"
                            ? "border-amber-200 bg-amber-50 text-amber-900"
                            : "border-navy-200 bg-navy-50 text-navy-800",
                      )}
                    >
                      <p className="font-semibold">
                        {alert.surface} · {alert.code.replace(/_/g, " ").toLowerCase()}
                      </p>
                      <p className="mt-1 leading-relaxed">{alert.message}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="flex items-start gap-2 text-sm text-navy-700">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy-500" aria-hidden="true" />
                  No security alerts were raised for this input.
                </p>
              )}

              <p className="border-t border-navy-100 pt-3 text-xs leading-relaxed text-navy-500">
                A clean security result means your input was processed safely. It is not evidence
                that the medical conclusion is correct.
              </p>
            </CardBody>
          </Card>

          {/* Actions */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link to="/patient/assessments/new">
              <Button variant="outline" fullWidth iconLeft={<CalendarPlus className="h-4 w-4" aria-hidden="true" />}>
                Start a new assessment
              </Button>
            </Link>
            <Link to="/patient">
              <Button variant="ghost" fullWidth>
                Return to overview
              </Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
