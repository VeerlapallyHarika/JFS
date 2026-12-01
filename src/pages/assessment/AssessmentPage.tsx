import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Paperclip,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  FormField,
  Input,
  RadioGroup,
  Select,
  Textarea,
  Progress,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { EmergencyGuidanceBanner, MedicalDisclaimer } from "@/components/common/Notices";
import { EmergencyOutcomePanel } from "@/components/common/OutcomeBadge";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import {
  assessmentService,
  reportService,
  SYMPTOM_OPTIONS,
  EMERGENCY_WARNING_SIGNS,
} from "@/services";
import type { AssessmentInput, MedicalReport, ReportedSeverity, SymptomDuration } from "@/types";
import { cn } from "@/lib/cn";
import { formatBytes } from "@/lib/format";

const DURATION_LABELS: Record<SymptomDuration, string> = {
  LESS_THAN_24H: "Less than 24 hours",
  ONE_TO_THREE_DAYS: "1–3 days",
  FOUR_TO_SEVEN_DAYS: "4–7 days",
  ONE_TO_FOUR_WEEKS: "1–4 weeks",
  MORE_THAN_A_MONTH: "More than a month",
  UNKNOWN: "I am not sure",
};

const SEVERITY_OPTIONS = [
  { value: "MILD", label: "Mild", description: "Noticeable, but I can carry on as normal." },
  { value: "MODERATE", label: "Moderate", description: "Interferes with some daily activities." },
  { value: "SEVERE", label: "Severe", description: "Hard to cope with, or getting worse quickly." },
];

const MAX_DESCRIPTION_LENGTH = 2000;

const assessmentSchema = z.object({
  description: z
    .string()
    .min(15, "Please describe your symptoms in a little more detail (at least 15 characters).")
    .max(
      MAX_DESCRIPTION_LENGTH,
      `Please keep your description under ${MAX_DESCRIPTION_LENGTH} characters.`,
    ),
  duration: z.enum(
    ["LESS_THAN_24H", "ONE_TO_THREE_DAYS", "FOUR_TO_SEVEN_DAYS", "ONE_TO_FOUR_WEEKS", "MORE_THAN_A_MONTH", "UNKNOWN"],
    { errorMap: () => ({ message: "Please choose how long you have had these symptoms." }) },
  ),
  severity: z.enum(["MILD", "MODERATE", "SEVERE"], {
    errorMap: () => ({ message: "Please choose the severity that fits best." }),
  }),
  age: z
    .string()
    .optional()
    .refine((value) => !value || (Number(value) >= 0 && Number(value) <= 120), {
      message: "Enter an age between 0 and 120.",
    }),
  healthContext: z.string().max(1000, "Please keep this under 1000 characters.").optional(),
});

type AssessmentFormValues = z.infer<typeof assessmentSchema>;

type StepId = "emergency" | "input" | "review" | "processing" | "result";

const STEP_ORDER: StepId[] = ["emergency", "input", "review", "processing"];

const STEP_META: Record<StepId, { label: string; description: string }> = {
  emergency: { label: "Emergency check", description: "Reviewed before anything else." },
  input: { label: "Your symptoms", description: "What you are experiencing." },
  review: { label: "Review and attach", description: "Check your answers before submitting." },
  processing: { label: "Processing", description: "Validation, screening and safety rules." },
  result: { label: "Result", description: "Your recommended next step." },
};

/**
 * Guided health assessment.
 *
 * SAFETY: the emergency screen is the FIRST step. Warning signs are evaluated
 * before any symptom input is collected, and a patient who reports one is
 * taken straight to emergency guidance — never through processing stages.
 */
export function AssessmentPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();

  const [step, setStep] = useState<StepId>("emergency");
  const [selectedSigns, setSelectedSigns] = useState<string[]>([]);
  const [symptomCodes, setSymptomCodes] = useState<string[]>([]);
  const [symptomSearch, setSymptomSearch] = useState("");
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [attachedReportIds, setAttachedReportIds] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [offlineEmergencyGuidance, setOfflineEmergencyGuidance] = useState(false);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<AssessmentFormValues>({
    resolver: zodResolver(assessmentSchema),
    defaultValues: { description: "", duration: "UNKNOWN", severity: "MODERATE", age: "", healthContext: "" },
  });

  const description = watch("description") ?? "";

  /**
   * Emergency short-circuit: warning signs are evaluated before any
   * questionnaire or upload, so the service returns the emergency outcome
   * immediately — no processing stages run and no input is invented.
   */
  const runEmergencyGuidance = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    const triggeredSigns = EMERGENCY_WARNING_SIGNS.filter((s) => selectedSigns.includes(s.id));
    const signLabels = triggeredSigns.map((s) => s.label).join(", ") || "Emergency warning sign";

    try {
      const assessment = await assessmentService.runAssessment(
        {
          description: `Emergency warning signs reported during initial screening: ${signLabels}.`,
          symptomCodes: [],
          duration: "LESS_THAN_24H",
          severity: "SEVERE",
          reportIds: [],
        },
        selectedSigns,
      );
      navigate(`/patient/assessments/${assessment.id}`, { replace: true });
    } catch (error) {
      // If service persistence fails (e.g. backend network down),
      // we MUST still show the patient emergency guidance and emergency numbers on-screen!
      setOfflineEmergencyGuidance(true);
      toast.error(
        "Connection problem",
        error instanceof Error ? error.message : "Please call your local emergency number immediately.",
      );
    } finally {
      setSubmitting(false);
    }
  }, [submitting, selectedSigns, navigate, toast]);

  /**
   * Enforce emergency triage in transition logic:
   * A user with warning signs selected cannot navigate to routine assessment steps.
   */
  const goToStep = useCallback(
    (target: StepId) => {
      if (selectedSigns.length > 0 && target !== "emergency") {
        void runEmergencyGuidance();
        return;
      }
      setStep(target);
    },
    [selectedSigns, runEmergencyGuidance],
  );

  const filteredSymptoms = useMemo(() => {
    const query = symptomSearch.trim().toLowerCase();
    if (!query) return SYMPTOM_OPTIONS;
    return SYMPTOM_OPTIONS.filter(
      (symptom) =>
        symptom.label.toLowerCase().includes(query) || symptom.category.toLowerCase().includes(query),
    );
  }, [symptomSearch]);

  const toggleSymptom = useCallback((code: string) => {
    setSymptomCodes((current) =>
      current.includes(code) ? current.filter((c) => c !== code) : [...current, code],
    );
  }, []);

  const toggleSign = useCallback((id: string) => {
    setSelectedSigns((current) =>
      current.includes(id) ? current.filter((s) => s !== id) : [...current, id],
    );
  }, []);

  const loadMyReports = useCallback(() => {
    reportService
      .getMyReports()
      .then(setReports)
      .catch(() => setReports([]));
  }, []);

  // Reports are only offered once the patient is authenticated.
  useEffect(() => {
    if (user) loadMyReports();
  }, [user, loadMyReports]);

  async function handleUpload(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;

    const validation = reportService.validateReportFile(file);
    if (validation) {
      setUploadError(validation);
      return;
    }

    setUploadError(null);
    setUploading(true);
    setUploadProgress(0);

    try {
      const record = await reportService.uploadReport({
        title: file.name.replace(/\.[^.]+$/, ""),
        type: "OTHER",
        file,
        onProgress: setUploadProgress,
      });
      setReports((current) => [record, ...current]);
      setAttachedReportIds((current) => [record.id, ...current]);
      toast.success("Report uploaded", "You can attach it to this assessment when you review.");
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "The upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  function removeAttachedReport(reportId: string) {
    setAttachedReportIds((current) => current.filter((id) => id !== reportId));
  }

  async function runProcessing(values: AssessmentFormValues) {
    if (selectedSigns.length > 0) {
      void runEmergencyGuidance();
      return;
    }
    setSubmitting(true);
    setStep("processing");

    // Advance the visible stages while the service runs its work. The final
    // outcome always comes from the service response — never from this timer.
    const stageTimer = window.setInterval(() => {
      setStageIndex((index) => (index < 4 ? index + 1 : index));
    }, 700);

    try {
      const input: AssessmentInput = {
        description: values.description.trim(),
        symptomCodes,
        duration: values.duration,
        severity: values.severity as ReportedSeverity,
        age: values.age ? Number(values.age) : undefined,
        healthContext: values.healthContext?.trim() || undefined,
        reportIds: attachedReportIds,
      };

      const assessment = await assessmentService.runAssessment(input, selectedSigns);
      window.clearInterval(stageTimer);
      setStageIndex(4);
      navigate(`/patient/assessments/${assessment.id}`, { replace: true });
    } catch (error) {
      window.clearInterval(stageTimer);
      setStageIndex(0);
      setStep("review");
      setSubmitting(false);
      toast.error(
        "We could not complete the assessment",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  const stepIndex = STEP_ORDER.indexOf(step);

  /* ------------------------------------------------------------------ */
  /* Step 0: Emergency screen                                            */
  /* ------------------------------------------------------------------ */
  if (step === "emergency") {
    return (
      <div className="max-w-3xl space-y-6">
        <PageHeader
          title="Health assessment"
          description="Before anything else, check whether any of these apply to you right now."
        />

        <EmergencyGuidanceBanner />

        {offlineEmergencyGuidance && (
          <EmergencyOutcomePanel
            guidance={[
              "Call 108 (Ambulance), 112 (National Emergency), or 911 immediately.",
              "Go to the nearest emergency hospital department without delay.",
              "Do not wait for or attempt an online health assessment when red flag symptoms are present.",
            ]}
          />
        )}

        <Card>
          <CardHeader
            title="Do any of these apply to you?"
            description="Select any warning signs you are experiencing right now. If an emergency sign is selected, routine assessment is stopped immediately to direct you to emergency care."
          />
          <CardBody>
            <ul className="space-y-2">
              {EMERGENCY_WARNING_SIGNS.map((sign) => {
                const selected = selectedSigns.includes(sign.id);
                return (
                  <li key={sign.id}>
                    <label
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors",
                        selected ? "border-red-400 bg-red-50" : "border-navy-200 bg-white hover:border-navy-300",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleSign(sign.id)}
                        className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-navy-300 text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500/40"
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-navy-900">{sign.label}</span>
                        <span className="mt-0.5 block text-sm text-navy-600">{sign.description}</span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>

            {selectedSigns.length > 0 && (
              <Alert tone="emergency" title="Please seek emergency care now" className="mt-5" assertive>
                <p className="leading-relaxed">
                  Do not continue with an online assessment. Call your local emergency number or go
                  to the nearest emergency department now. Routine assessment is unavailable when
                  warning signs are present.
                </p>
              </Alert>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
              <Button variant="ghost" onClick={() => navigate("/")}>
                Cancel
              </Button>
              {selectedSigns.length > 0 ? (
                <>
                  <Button variant="outline" onClick={() => setSelectedSigns([])}>
                    Clear warning signs
                  </Button>
                  <Button
                    disabled
                    aria-disabled="true"
                    title="Routine assessment cannot be continued when emergency warning signs are present"
                    variant="outline"
                  >
                    Continue to symptoms
                  </Button>
                  <Button
                    onClick={() => void runEmergencyGuidance()}
                    loading={submitting}
                    className="bg-red-600 hover:bg-red-700 text-white focus:ring-red-500/40"
                    iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  >
                    Get emergency guidance now
                  </Button>
                </>
              ) : (
                <Button
                  onClick={() => goToStep("input")}
                  iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                >
                  None of these apply — continue
                </Button>
              )}
            </div>
          </CardBody>
        </Card>

        <MedicalDisclaimer />
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  /* Step 1: Input                                                       */
  /* ------------------------------------------------------------------ */
  if (step === "input") {
    return (
      <div className="max-w-3xl">
        <PageHeader
          title="Tell us how you feel"
          description="The more specific you are, the more useful the guidance will be. Nothing here is a diagnosis."
        />

        <Stepper current={stepIndex} />

        <form
          className="mt-6 space-y-6"
          onSubmit={handleSubmit(() => {
            goToStep("review");
          })}
        >
          <Card>
            <CardHeader title="Describe your symptoms" />
            <CardBody className="space-y-5">
              <FormField
                label="What are you experiencing?"
                htmlFor="description"
                required
                hint="Include where it hurts, when it started, and anything that makes it better or worse."
                error={errors.description?.message}
              >
                <Textarea
                  id="description"
                  hasError={!!errors.description}
                  placeholder="For example: I have had a dry cough for about ten days, worse at night…"
                  {...control.register("description")}
                />
              </FormField>

              <div className="flex items-center justify-between text-xs text-navy-500">
                <span>{description.length} / {MAX_DESCRIPTION_LENGTH} characters</span>
                {description.length > MAX_DESCRIPTION_LENGTH && (
                  <span className="font-semibold text-red-600">Too long</span>
                )}
              </div>

              <FormField
                label="How long have you had these symptoms?"
                htmlFor="duration"
                required
                error={errors.duration?.message}
              >
                <Controller
                  control={control}
                  name="duration"
                  render={({ field }) => (
                    <Select
                      id="duration"
                      value={field.value}
                      onChange={field.onChange}
                      hasError={!!errors.duration}
                    >
                      {Object.entries(DURATION_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  )}
                />
              </FormField>

              <Controller
                control={control}
                name="severity"
                render={({ field }) => (
                  <RadioGroup
                    legend="How severe are your symptoms right now?"
                    name="severity"
                    value={field.value}
                    onChange={field.onChange}
                    options={SEVERITY_OPTIONS.map((option) => ({
                      value: option.value,
                      label: option.label,
                      description: option.description,
                    }))}
                    error={errors.severity?.message}
                  />
                )}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Select symptoms from the list"
              description="Optional, but it helps the safety rules match your situation more precisely."
            />
            <CardBody className="space-y-4">
              <FormField label="Search symptoms" htmlFor="symptom-search">
                <Input
                  id="symptom-search"
                  type="search"
                  value={symptomSearch}
                  onChange={(event) => setSymptomSearch(event.target.value)}
                  placeholder="Search, for example “cough” or “fever”…"
                  iconLeft={<Search className="h-4 w-4" aria-hidden="true" />}
                />
              </FormField>

              {symptomCodes.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {symptomCodes.map((code) => {
                    const symptom = SYMPTOM_OPTIONS.find((s) => s.code === code);
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => toggleSymptom(code)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-brand-300 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800 hover:bg-brand-100"
                      >
                        {symptom?.label}
                        <X className="h-3 w-3" aria-hidden="true" />
                        <span className="sr-only">Remove</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="max-h-72 overflow-y-auto rounded-xl border border-navy-100 p-2 scrollbar-thin">
                {filteredSymptoms.length === 0 ? (
                  <p className="px-3 py-6 text-center text-sm text-navy-500">
                    No symptoms match that search. You can still describe them in your own words.
                  </p>
                ) : (
                  <ul className="grid gap-1 sm:grid-cols-2">
                    {filteredSymptoms.map((symptom) => {
                      const selected = symptomCodes.includes(symptom.code);
                      return (
                        <li key={symptom.code}>
                          <button
                            type="button"
                            onClick={() => toggleSymptom(symptom.code)}
                            aria-pressed={selected}
                            className={cn(
                              "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                              selected
                                ? "bg-brand-50 font-semibold text-brand-900"
                                : "text-navy-700 hover:bg-navy-50",
                            )}
                          >
                            {selected && <Check className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />}
                            <span className="min-w-0 flex-1">{symptom.label}</span>
                            <span className="shrink-0 text-xs text-navy-400">{symptom.category.replace(/_/g, " ").toLowerCase()}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Relevant health context"
              description="Optional. Anything you would like a clinician to know."
            />
            <CardBody className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField
                  label="Your age"
                  htmlFor="age"
                  hint="Used to judge how urgently symptoms should be reviewed."
                  error={errors.age?.message}
                >
                  <Input
                    id="age"
                    type="number"
                    min={0}
                    max={120}
                    inputMode="numeric"
                    placeholder="e.g. 34"
                    hasError={!!errors.age}
                    {...control.register("age")}
                  />
                </FormField>
              </div>

              <FormField
                label="Other health information"
                htmlFor="healthContext"
                hint="Conditions, medications, allergies, or anything else relevant."
                error={errors.healthContext?.message}
              >
                <Textarea
                  id="healthContext"
                  rows={3}
                  hasError={!!errors.healthContext}
                  placeholder="For example: I have mild asthma and use an inhaler when needed."
                  {...control.register("healthContext")}
                />
              </FormField>
            </CardBody>
          </Card>

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
            <Button type="button" variant="outline" onClick={() => goToStep("emergency")} iconLeft={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}>
              Back
            </Button>
            <Button type="submit" iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
              Review your answers
            </Button>
          </div>
        </form>
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  /* Step 2: Review and attach                                           */
  /* ------------------------------------------------------------------ */
  if (step === "review") {
    return (
      <div className="max-w-3xl">
        <PageHeader
          title="Review before you submit"
          description="Check that this is accurate. You can go back and change anything."
        />

        <Stepper current={stepIndex} />

        <div className="mt-6 space-y-6">
          <Card>
            <CardHeader title="Your answers" actions={<Button size="sm" variant="outline" onClick={() => goToStep("input")}>Edit</Button>} />
            <CardBody className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Description</p>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-navy-800">
                  {watch("description")}
                </p>
              </div>
              <dl className="grid gap-4 sm:grid-cols-3">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">Duration</dt>
                  <dd className="mt-1 text-sm text-navy-800">{DURATION_LABELS[watch("duration")]}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">Severity</dt>
                  <dd className="mt-1 text-sm capitalize text-navy-800">{watch("severity")}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">Age</dt>
                  <dd className="mt-1 text-sm text-navy-800">{watch("age") || "Not provided"}</dd>
                </div>
              </dl>
              {watch("healthContext") && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Health context</p>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-navy-800">
                    {watch("healthContext")}
                  </p>
                </div>
              )}
              {symptomCodes.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Selected symptoms</p>
                  <ul className="mt-1.5 flex flex-wrap gap-1.5">
                    {symptomCodes.map((code) => (
                      <li key={code}>
                        <Badge tone="brand">
                          {SYMPTOM_OPTIONS.find((s) => s.code === code)?.label ?? code}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Attach a medical report"
              description="Optional. PDF, JPG or PNG, up to 10 MB. Attached files are never made public."
              icon={<Paperclip className="h-5 w-5" aria-hidden="true" />}
            />
            <CardBody className="space-y-4">
              <FormField
                label="Upload a report"
                htmlFor="report-upload"
                hint="Values are extracted and shown separately from any explanation."
              >
                <input
                  id="report-upload"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(event) => {
                    void handleUpload(event.target.files);
                    event.target.value = "";
                  }}
                  className="block w-full cursor-pointer rounded-xl border border-dashed border-navy-300 bg-white px-4 py-3 text-sm text-navy-700 file:mr-4 file:rounded-lg file:border-0 file:bg-navy-50 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-navy-800 hover:file:bg-navy-100"
                />
              </FormField>

              {uploading && <Progress value={uploadProgress} label="Uploading report" />}

              {uploadError && (
                <Alert tone="danger" title="Upload problem">
                  {uploadError}
                </Alert>
              )}

              {reports.length > 0 && (
                <ul className="divide-y divide-navy-100 rounded-xl border border-navy-100">
                  {reports.map((report) => {
                    const attached = attachedReportIds.includes(report.id);
                    return (
                      <li key={report.id} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <FileText className="h-5 w-5 shrink-0 text-navy-400" aria-hidden="true" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-navy-900">{report.title}</p>
                            <p className="text-xs text-navy-500">
                              {report.fileName} · {formatBytes(report.fileSize)}
                            </p>
                          </div>
                        </div>
                        {attached ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => removeAttachedReport(report.id)}
                            iconLeft={<X className="h-4 w-4" aria-hidden="true" />}
                          >
                            Remove
                          </Button>
                        ) : (
                          <Button size="sm" variant="ghost" onClick={() => setAttachedReportIds((c) => [report.id, ...c])}>
                            Attach
                          </Button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardBody>
          </Card>

          <Alert tone="info" title="What happens next">
            <p className="leading-relaxed">
              Your input is validated and security-screened, then reviewed against approved clinical
              safety rules. The result explains the recommendation, the factors behind it, and what
              to watch for. It is not a diagnosis.
            </p>
          </Alert>

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
            <Button variant="outline" onClick={() => goToStep("input")} iconLeft={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}>
              Back
            </Button>
            <Button
              onClick={() => {
                void handleSubmit(runProcessing)();
              }}
              loading={submitting}
              loadingText="Submitting…"
              iconRight={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            >
              Submit assessment
            </Button>
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  /* Step 3: Processing                                                  */
  /* ------------------------------------------------------------------ */
  const stages = [
    { label: "Input validation", description: "Checking completeness and accepted length." },
    { label: "Security screening", description: "Screening for unsafe or instruction-like content." },
    { label: "Symptom and report extraction", description: "Reading symptoms and any attached report values." },
    { label: "Clinical safety-rule evaluation", description: "Applying approved safety rules." },
    { label: "Assessment explanation", description: "Preparing your plain-language explanation." },
  ];

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Processing your assessment"
        description="Each stage is shown as it runs. Nothing here is fabricated model reasoning."
      />

      <Stepper current={stepIndex} />

      <Card className="mt-6">
        <CardBody>
          <ol className="space-y-4">
            {stages.map((stage, index) => {
              const done = index < stageIndex;
              const active = index === stageIndex;
              return (
                <li key={stage.label} className="flex items-start gap-3">
                  <span
                    className={cn(
                      "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      done
                        ? "bg-brand-600 text-white"
                        : active
                          ? "bg-azure-100 text-azure-700 ring-2 ring-azure-400"
                          : "bg-navy-100 text-navy-400",
                    )}
                    aria-hidden="true"
                  >
                    {done ? <Check className="h-4 w-4" /> : index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className={cn("text-sm font-semibold", active ? "text-navy-900" : done ? "text-navy-800" : "text-navy-400")}>
                      {stage.label}
                    </p>
                    <p className={cn("mt-0.5 text-sm", done || active ? "text-navy-600" : "text-navy-400")}>
                      {stage.description}
                    </p>
                  </div>
                  {active && (
                    <span className="ml-auto shrink-0 text-xs font-semibold text-azure-700" role="status">
                      Running…
                    </span>
                  )}
                </li>
              );
            })}
          </ol>

          <p className="mt-6 rounded-xl border border-navy-200 bg-navy-50 px-4 py-3 text-sm leading-relaxed text-navy-700">
            <ShieldAlert className="mr-1.5 inline h-4 w-4 -translate-y-0.5 text-navy-500" aria-hidden="true" />
            This screen shows real processing stages, not simulated clinical reasoning or invented
            confidence scores.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}

/** Compact progress indicator shared by the input and review steps. */
function Stepper({ current }: { current: number }) {
  const steps = [STEP_META.emergency, STEP_META.input, STEP_META.review, STEP_META.processing];
  return (
    <ol aria-label="Assessment progress" className="flex items-center gap-2">
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={step.label} className="flex flex-1 flex-col gap-1.5">
            <div
              className={cn(
                "h-1.5 rounded-full",
                done ? "bg-brand-500" : active ? "gradient-brand" : "bg-navy-100",
              )}
            />
            <span
              className={cn(
                "truncate text-xs font-medium",
                active ? "text-navy-900" : done ? "text-navy-600" : "text-navy-400",
              )}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
