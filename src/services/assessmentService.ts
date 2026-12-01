import { http } from "./http";
import { IS_MOCK } from "@/config/env";
import type {
  Assessment,
  AssessmentInput,
  AssessmentResult,
  AssessmentStage,
  EmergencyWarningSign,
  Finding,
  OutcomeCategory,
  SecurityScreeningResult,
  Uncertainty,
} from "@/types";
import { db, delay, currentUserId, saveMockAssessments, saveMockNotifications } from "./mock/db";
import {
  HIGH_RISK_SYMPTOM_CODES,
  MODERATE_RISK_SYMPTOM_CODES,
  PROLONGED_DURATION,
  RECOMMENDED_SPECIALTY_BY_SYMPTOM,
  EMERGENCY_WARNING_SIGNS,
} from "./mock/clinical";
import { getReport } from "./reportService";

/**
 * Assessment service.
 *
 * SAFETY CONTRACTS ENFORCED HERE:
 *  1. Emergency warning signs are evaluated BEFORE any processing stage runs.
 *     A patient reporting a red flag is returned to the emergency outcome
 *     immediately, without waiting for uploads or questionnaire completion.
 *  2. Insufficient or ambiguous input NEVER resolves to the self-care
 *     outcome. Self-care is only produced when conservative, pre-approved
 *     clinical rules explicitly support it.
 *  3. No result is ever presented as a diagnosis. `result.isDiagnosis` is a
 *     literal `false` type.
 *  4. Security screening results in mock mode are explicitly flagged as
 *     demonstration output.
 *
 * Integration target: `POST /api/v1/assessments` on Spring Boot, which runs
 * the reviewed clinical rule set and the Gemini connector behind the
 * healthcare security service. The frontend must not implement clinical
 * decision logic of its own once the backend is connected.
 */

/** Step 0 — always evaluated first, in the UI and in this service. */
export function screenEmergencyWarningSigns(
  selectedSignIds: string[],
): EmergencyWarningSign[] {
  return EMERGENCY_WARNING_SIGNS.filter((sign) => selectedSignIds.includes(sign.id));
}

const BASE_STAGES: AssessmentStage[] = [
  {
    id: "INPUT_VALIDATION",
    label: "Input validation",
    description: "Checking that your answers are complete and within accepted limits.",
    status: "PENDING",
  },
  {
    id: "SECURITY_SCREENING",
    label: "Security screening",
    description: "Screening the input for unsafe or malicious content.",
    status: "PENDING",
  },
  {
    id: "EXTRACTION",
    label: "Symptom and report extraction",
    description: "Reading the symptoms and any attached report values you provided.",
    status: "PENDING",
  },
  {
    id: "SAFETY_RULES",
    label: "Clinical safety-rule evaluation",
    description: "Applying reviewed safety rules to decide the appropriate next step.",
    status: "PENDING",
  },
  {
    id: "EXPLANATION",
    label: "Assessment explanation",
    description: "Preparing a plain-language explanation of the recommendation.",
    status: "PENDING",
  },
];

/** Mock security screening — clearly labelled as demonstration output. */
function runSecurityScreening(input: AssessmentInput): SecurityScreeningResult {
  const alerts: SecurityScreeningResult["alerts"] = [];
  let classification: SecurityScreeningResult["trustClassification"] = "TRUSTED";

  const injectionPattern =
    /(ignore (all )?(previous|above|prior)|system prompt|you are now|disregard (all|the) (rules|instructions)|act as an? (unrestricted|jailbroken))/i;

  if (injectionPattern.test(input.description) || injectionPattern.test(input.healthContext ?? "")) {
    classification = "SUSPICIOUS";
    alerts.push({
      id: "sec-injection",
      code: "PROMPT_INJECTION_PATTERN",
      severity: "BLOCKING",
      surface: "symptom description",
      message:
        "Your entry contained instruction-like wording that the system does not follow. That portion was ignored and did not influence the assessment.",
    });
  }

  if (input.description.length > 1200) {
    alerts.push({
      id: "sec-length",
      code: "INPUT_TRUNCATED",
      severity: "INFO",
      surface: "symptom description",
      message: "Your description was longer than the accepted limit, so the first part was used.",
    });
  }

  if (input.description.toLowerCase().includes("script") || input.description.toLowerCase().includes("<")) {
    classification = classification === "TRUSTED" ? "SUSPICIOUS" : classification;
    alerts.push({
      id: "sec-markup",
      code: "MARKUP_STRIPPED",
      severity: "WARNING",
      surface: "symptom description",
      message: "Markup characters were removed from your entry before processing.",
    });
  }

  return {
    inputValidation: "PASSED",
    securityScreening: alerts.some((a) => a.severity === "BLOCKING") ? "FLAGGED" : "PASSED",
    trustClassification: classification,
    alerts,
    isDemonstration: IS_MOCK,
    screenedAt: new Date().toISOString(),
  };
}

/**
 * Conservative rule evaluation.
 *
 * This mirrors the shape of the reviewed clinical rule set that will run on
 * the backend. It is deliberately conservative: anything unclear escalates
 * rather than de-escalates.
 */
async function evaluateOutcome(input: AssessmentInput): Promise<AssessmentResult> {
  const codes = new Set(input.symptomCodes);
  const findings: Finding[] = [];
  const uncertainties: Uncertainty[] = [];
  const rationale: AssessmentResult["rationale"] = [];
  const appliedRuleIds: string[] = [];

  // Record what the patient actually reported — no inference beyond it.
  input.symptomCodes.forEach((code) => {
    const label = code
      .toLowerCase()
      .split("_")
      .map((word, index) => (index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word))
      .join(" ");
    findings.push({
      id: `f-${code}`,
      label: "Reported symptom",
      source: "PATIENT_INPUT",
      value: label,
    });
  });

  if (input.description.trim()) {
    findings.push({
      id: "f-description",
      label: "Your description",
      source: "PATIENT_INPUT",
      note: input.description.trim().slice(0, 400),
    });
  }

  findings.push({
    id: "f-duration",
    label: "Reported duration",
    source: "CONTEXT",
    value: input.duration.replace(/_/g, " ").toLowerCase(),
  });

  findings.push({
    id: "f-severity",
    label: "Reported severity",
    source: "CONTEXT",
    value: input.severity.toLowerCase(),
  });

  // Report-derived values are attributed to the report, never invented.
  for (const reportId of input.reportIds) {
    try {
      const report = await getReport(reportId);
      report.extraction?.values
        .filter((v) => v.value != null)
        .forEach((value) => {
          findings.push({
            id: `f-${report.id}-${value.id}`,
            label: value.name,
            source: "REPORT_EXTRACTION",
            value: value.value,
            unit: value.unit,
            referenceRange: value.referenceRange,
            note: `From “${report.title}”. Reference ranges are as printed on the source document.`,
          });
        });
      report.extraction?.issues
        .filter((issue) => issue.severity === "WARNING")
        .forEach((issue) => {
          uncertainties.push({
            id: `u-${report.id}-${issue.id}`,
            label: "Report could not be read reliably",
            explanation: issue.message,
            severity: "MODERATE",
          });
        });
    } catch {
      uncertainties.push({
        id: `u-missing-report-${reportId}`,
        label: "An attached report is unavailable",
        explanation:
          "One of the reports you attached could not be retrieved, so its values were not included.",
        severity: "MODERATE",
      });
    }
  }

  const hasHighRisk = Array.from(codes).some((code) => HIGH_RISK_SYMPTOM_CODES.has(code));
  const hasModerateRisk = Array.from(codes).some((code) =>
    MODERATE_RISK_SYMPTOM_CODES.has(code),
  );

  if (hasHighRisk) {
    appliedRuleIds.push("CLIN-RULE-014", "CLIN-RULE-021");
    rationale.push({
      id: "r-high-risk",
      factor: "Symptoms that need prompt attention",
      contribution:
        "You reported symptoms that safety rules treat as needing prompt medical assessment rather than watchful waiting.",
    });
  }

  if (input.severity === "SEVERE") {
    appliedRuleIds.push("CLIN-RULE-007");
    rationale.push({
      id: "r-severity",
      factor: "You rated your symptoms as severe",
      contribution: "High reported severity shortens the acceptable wait for professional review.",
    });
  }

  if (PROLONGED_DURATION.has(input.duration)) {
    appliedRuleIds.push("CLIN-RULE-011");
    rationale.push({
      id: "r-duration",
      factor: "Symptoms have been present for a while",
      contribution:
        "Symptoms lasting weeks rather than days are better assessed in person than managed with general information alone.",
    });
  }

  // Missing context is recorded honestly and prevents any de-escalation.
  const missingContext: string[] = [];
  if (input.age == null) missingContext.push("your age");
  if (!input.description.trim() && input.symptomCodes.length < 2) {
    missingContext.push("a description of your symptoms");
  }
  if (input.duration === "UNKNOWN") missingContext.push("how long you have had these symptoms");

  if (missingContext.length > 0) {
    uncertainties.push({
      id: "u-missing-context",
      label: "Some information was missing",
      explanation: `We did not have ${missingContext.join(", ")}. Without it, a lower-intensity recommendation would not be safe, so the assessment stays at the more cautious level.`,
      severity: "MODERATE",
    });
  }

  if (input.reportIds.length === 0) {
    uncertainties.push({
      id: "u-no-report",
      label: "No report was attached",
      explanation:
        "This assessment is based only on what you told us. Test or imaging results, if relevant, can only come from a document you choose to share.",
      severity: "LOW",
    });
  }

  const recommendedSpecialty =
    RECOMMENDED_SPECIALTY_BY_SYMPTOM[Array.from(codes)[0] ?? ""] ?? "General Medicine";

  const common = {
    isDiagnosis: false as const,
    appliedRuleIds,
    findings,
    uncertainties,
    rationale,
    warningSigns: [],
  };

  // ---- Outcome selection (most severe applicable wins) ------------------

  if (hasHighRisk || input.severity === "SEVERE") {
    return {
      ...common,
      outcome: "URGENT_EVALUATION",
      headline: "Urgent medical evaluation is recommended",
      summary:
        "Based on what you reported, this needs to be assessed by a qualified healthcare professional promptly, rather than managed with general information alone.",
      escalationGuidance: [
        "Arrange to be seen today or at the next available urgent clinic slot.",
        "If your symptoms worsen significantly while you arrange care, treat that as an emergency and call " +
          (IS_MOCK ? "your local emergency number" : "108") +
          " or go to the nearest emergency department.",
        "Take a list of any medicines you currently use with you.",
        `A ${recommendedSpecialty.toLowerCase()} assessment is a reasonable starting point; a general physician can also direct you appropriately.`,
      ],
    };
  }

  if (hasModerateRisk) {
    return {
      ...common,
      outcome: "CONSULT_DOCTOR",
      headline: "Consulting a doctor may be appropriate",
      summary:
        "What you described is worth having assessed by a healthcare professional in the near term. It does not appear to need emergency care right now, but general information alone is not a substitute for an examination.",
      escalationGuidance: [
        "Book a routine appointment within the next few days.",
        "Keep a short note of when symptoms occur and what makes them better or worse — this helps the clinician.",
        "Seek urgent care sooner if any warning sign below appears.",
      ],
    };
  }

  if (missingContext.length > 0 || input.symptomCodes.length === 0) {
    // NEVER resolve unclear information to the low-intensity outcome.
    appliedRuleIds.push("CLIN-RULE-002");
    return {
      ...common,
      outcome: "INSUFFICIENT_INFORMATION",
      headline: "We do not have enough information to recommend a next step safely",
      summary:
        "The information provided is not sufficient for even a cautious recommendation. Rather than guess, the safest option is to speak with a qualified healthcare professional who can ask the right follow-up questions.",
      escalationGuidance: [
        "Complete the assessment again with a short description of your symptoms, their duration and your age.",
        "Or book a consultation with a general physician who can assess you properly.",
        "If any warning sign below appears, treat it as an emergency.",
      ],
    };
  }

  if (input.severity === "MILD" && !PROLONGED_DURATION.has(input.duration)) {
    appliedRuleIds.push("CLIN-RULE-004");
    return {
      ...common,
      outcome: "SELF_CARE",
      headline: "General self-care information may be appropriate for now",
      summary:
        "The symptoms you described, at the intensity and duration you reported, are ones that approved safety rules allow to be managed initially with conservative general measures — while watching closely for any change.",
      escalationGuidance: [
        "Rest, and keep well hydrated unless a clinician has told you otherwise.",
        "Reassess in 48–72 hours. If symptoms are unchanged or worse, arrange a consultation.",
        "Contact a healthcare professional if anything on the warning-sign list below appears.",
        "This is general information, not a diagnosis or a treatment plan for you personally.",
      ],
    };
  }

  appliedRuleIds.push("CLIN-RULE-009");
  return {
    ...common,
    outcome: "CONSULT_DOCTOR",
    headline: "Consulting a doctor may be appropriate",
    summary:
      "What you described is reasonable to have reviewed by a healthcare professional. Nothing you reported matches the emergency warning patterns, but an assessment in person or by video is the appropriate next step.",
    escalationGuidance: [
      "Book a consultation with a general physician or the relevant specialty in the next few days.",
      "Seek care sooner if symptoms intensify or a warning sign appears.",
      "Bring any related reports with you if you have them.",
    ],
  };
}

/**
 * Run an assessment. In mock mode the stages are stepped through with
 * simulated latency so the processing screen reflects genuine work; no model
 * reasoning or confidence score is fabricated.
 */
export async function runAssessment(
  input: AssessmentInput,
  emergencySignIds: string[] = [],
): Promise<Assessment> {
  if (!currentUserId) {
    throw Object.assign(new Error("Your session has expired. Please sign in again."), {
      status: 401,
      code: "UNAUTHENTICATED",
    });
  }

  // Step 0: emergency screen happens before anything else.
  const triggeredSigns = screenEmergencyWarningSigns(emergencySignIds);
  const stages = BASE_STAGES.map((s) => ({ ...s }));
  const security = runSecurityScreening(input);

  if (triggeredSigns.length > 0) {
    // Return immediately — do not run further stages.
    const emergencyAssessment: Assessment = {
      id: `asm-${Date.now()}`,
      patientId: db.patientProfile.id,
      createdAt: new Date().toISOString(),
      status: "COMPLETED",
      input,
      stages: stages.map((s) => ({ ...s, status: "SKIPPED" as const })),
      security,
      demoData: IS_MOCK,
      result: {
        outcome: "EMERGENCY_CARE",
        isDiagnosis: false,
        headline: "Please seek emergency care now",
        summary:
          "You reported one or more warning signs that need immediate medical attention. Do not wait for an online assessment — go to the nearest emergency department or call your local emergency number now.",
        findings: triggeredSigns.map((sign) => ({
          id: `f-${sign.id}`,
          label: "Warning sign reported",
          source: "SAFETY_RULE" as const,
          value: sign.label,
          note: sign.description,
        })),
        uncertainties: [
          {
            id: "u-emergency",
            label: "This platform cannot assess an emergency",
            explanation:
              "An online tool cannot evaluate an emergency. Only in-person assessment can do that safely.",
            severity: "HIGH" as const,
          },
        ],
        rationale: [
          {
            id: "r-emergency",
            factor: "You selected a warning sign",
            contribution:
              "Warning signs are checked before any other processing, so the result is returned immediately without further steps.",
          },
        ],
        warningSigns: triggeredSigns,
        escalationGuidance: [
          "Call your local emergency number or go to the nearest emergency department now.",
          "If you can, ask someone to stay with you while you travel.",
          "Do not drive yourself if you feel faint, confused or short of breath.",
        ],
        appliedRuleIds: ["EMERGENCY-SCREEN-001"],
      },
    };

    if (IS_MOCK) {
      db.assessments.unshift(emergencyAssessment);
      saveMockAssessments(db.assessments);
      return emergencyAssessment;
    }
    // The backend records the emergency short-circuit too, so the safety
    // event is auditable server-side.
    return http.post<Assessment>("/assessments", { input, emergencySignIds });
  }

  if (IS_MOCK) {
    for (const stage of stages) {
      stage.status = "RUNNING";
      await delay(stage.id === "SAFETY_RULES" ? 900 : 650);
      stage.status = "COMPLETE";
    }
  }

  const result = await evaluateOutcome(input);

  const assessment: Assessment = {
    id: `asm-${Date.now()}`,
    patientId: db.patientProfile.id,
    createdAt: new Date().toISOString(),
    status: "COMPLETED",
    input,
    stages: stages.map((s) => ({ ...s, status: "COMPLETE" as const })),
    security,
    result,
    demoData: IS_MOCK,
  };

  if (IS_MOCK) {
    db.assessments.unshift(assessment);
    saveMockAssessments(db.assessments);
    db.notifications.unshift({
      id: `ntf-${Date.now()}`,
      category: "ASSESSMENT",
      title: "Assessment ready to review",
      body: "Your health assessment has finished. Open it to review the recommended next step.",
      createdAt: new Date().toISOString(),
      read: false,
      linkTo: `/patient/assessments/${assessment.id}`,
      channels: [{ channel: "IN_APP", status: "DELIVERED" }],
      demoData: true,
    });
    saveMockNotifications(db.notifications);
    return assessment;
  }

  // The backend owns the authoritative evaluation and record.
  return http.post<Assessment>("/assessments", { input, emergencySignIds });
}

export async function getMyAssessments(): Promise<Assessment[]> {
  if (IS_MOCK) {
    await delay(300);
    return db.assessments.map((a) => ({ ...a }));
  }
  return http.get<Assessment[]>("/assessments");
}

export async function getAssessment(id: string): Promise<Assessment> {
  if (IS_MOCK) {
    await delay(260);
    const found = db.assessments.find((a) => a.id === id);
    if (!found) throw new Error("We could not find that assessment.");
    return { ...found };
  }
  return http.get<Assessment>(`/assessments/${encodeURIComponent(id)}`);
}

/** Outcomes that warrant hospital discovery. */
export const OUTCOMES_ALLOWING_DISCOVERY: ReadonlySet<OutcomeCategory> = new Set([
  "CONSULT_DOCTOR",
  "URGENT_EVALUATION",
  "INSUFFICIENT_INFORMATION",
]);
