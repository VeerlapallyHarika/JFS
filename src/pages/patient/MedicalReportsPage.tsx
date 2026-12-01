import { useCallback, useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertTriangle,
  FileText,
  FileUp,
  Link2,
  RefreshCw,
  Trash2,
  Unlink,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Dialog,
  ErrorState,
  FormField,
  Input,
  Progress,
  Select,
  SkeletonList,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DemoNotice } from "@/components/common/Notices";
import { useToast } from "@/context/ToastContext";
import {
  consentService,
  hospitalService,
  reportService,
} from "@/services";
import type { ConsentRecord, ExtractedValue, Hospital, MedicalReport, ReportType } from "@/types";
import { cn } from "@/lib/cn";
import { formatBytes, formatDateTime } from "@/lib/format";

const REPORT_TYPES: Array<{ value: ReportType; label: string }> = [
  { value: "BLOOD_TEST", label: "Blood test" },
  { value: "URINE_TEST", label: "Urine test" },
  { value: "IMAGING", label: "Imaging (X-ray, ultrasound, CT, MRI)" },
  { value: "PRESCRIPTION", label: "Prescription" },
  { value: "DISCHARGE_SUMMARY", label: "Discharge summary" },
  { value: "VITAL_SIGNS", label: "Vital signs" },
  { value: "OTHER", label: "Other document" },
];

const uploadSchema = z.object({
  title: z.string().min(2, "Give the report a short title."),
  type: z.enum(
    ["BLOOD_TEST", "URINE_TEST", "IMAGING", "PRESCRIPTION", "DISCHARGE_SUMMARY", "VITAL_SIGNS", "OTHER"],
    { errorMap: () => ({ message: "Choose the type of document." }) },
  ),
});

type UploadValues = z.infer<typeof uploadSchema>;

const FLAG_STYLES: Record<NonNullable<ExtractedValue["flag"]>, { label: string; className: string }> = {
  NORMAL: { label: "Within range", className: "border-brand-200 bg-brand-50 text-brand-800" },
  LOW: { label: "Low", className: "border-azure-200 bg-azure-50 text-azure-800" },
  HIGH: { label: "High", className: "border-amber-200 bg-amber-50 text-amber-800" },
  UNDETERMINED: { label: "Not determined", className: "border-navy-200 bg-navy-50 text-navy-700" },
};

/**
 * Medical report management.
 *
 * Extracted raw values are rendered separately from any AI-generated summary,
 * and missing values or ranges are never invented — a document that cannot be
 * read reliably asks the patient for a clearer copy instead.
 */
export function MedicalReportsPage() {
  const toast = useToast();
  const [reports, setReports] = useState<MedicalReport[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [shareDialogReport, setShareDialogReport] = useState<MedicalReport | null>(null);
  const [removeTarget, setRemoveTarget] = useState<MedicalReport | null>(null);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const sharingConsent = consents.find((c) => c.type === "SHARING_WITH_PROVIDER");
  const sharingAllowed = sharingConsent?.status === "GRANTED";

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<UploadValues>({
    resolver: zodResolver(uploadSchema),
    defaultValues: { title: "", type: "OTHER" },
  });

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      reportService.getMyReports(),
      consentService.getMyConsents().catch(() => [] as ConsentRecord[]),
      hospitalService.searchHospitals({ pageSize: 100 }).catch(() => ({ items: [] as Hospital[] })),
    ])
      .then(([reportData, consentData, hospitalData]) => {
        if (cancelled) return;
        setReports(reportData);
        setConsents(consentData);
        setHospitals(hospitalData.items);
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
  }, []);

  useEffect(() => load(), [load]);

  function onFileChange(fileList: FileList | null) {
    const file = fileList?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      setFileError(null);
      return;
    }
    const validation = reportService.validateReportFile(file);
    if (validation) {
      setSelectedFile(null);
      setFileError(validation);
      return;
    }
    setSelectedFile(file);
    setFileError(null);
  }

  async function onUpload(values: UploadValues) {
    if (!selectedFile) {
      setFileError("Choose a PDF, JPG or PNG file to upload.");
      return;
    }

    setUploadProgress(0);
    try {
      const record = await reportService.uploadReport({
        title: values.title,
        type: values.type,
        file: selectedFile,
        onProgress: setUploadProgress,
      });
      setReports((current) => [record, ...(current ?? [])]);
      toast.success("Report uploaded", "We will show extracted values once processing completes.");
      setUploadOpen(false);
      reset();
      setSelectedFile(null);
    } catch (err) {
      toast.error("Upload failed", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setUploadProgress(null);
    }
  }

  async function onRemove(report: MedicalReport) {
    setBusy(report.id);
    try {
      await reportService.removeReport(report.id);
      setReports((current) => (current ?? []).filter((r) => r.id !== report.id));
      toast.success("Report removed");
    } catch (err) {
      toast.error("Could not remove the report", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(null);
      setRemoveTarget(null);
    }
  }

  async function onShare(report: MedicalReport, hospitalId: string) {
    setBusy(report.id);
    try {
      const updated = await reportService.shareReport(report.id, hospitalId);
      setReports((current) =>
        (current ?? []).map((r) => (r.id === updated.id ? updated : r)),
      );
      toast.success("Report shared", "The consent you granted covers this sharing.");
      setShareDialogReport(null);
    } catch (err) {
      toast.error("Could not share the report", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function onUnshare(report: MedicalReport) {
    setBusy(report.id);
    try {
      const updated = await reportService.unshareReport(report.id);
      setReports((current) =>
        (current ?? []).map((r) => (r.id === updated.id ? updated : r)),
      );
      toast.success("Sharing withdrawn");
    } catch (err) {
      toast.error("Could not withdraw sharing", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Medical reports"
        description="Upload documents, review the values extracted from them, and control who can see them."
        actions={
          <Button
            onClick={() => setUploadOpen(true)}
            iconLeft={<FileUp className="h-4 w-4" aria-hidden="true" />}
          >
            Upload report
          </Button>
        }
      />

      <div className="mb-6 space-y-4">
        <DemoNotice>
          In this build no real document is parsed. Uploaded files are validated for type and size,
          then a demonstration record is created — no laboratory values are invented for them.
        </DemoNotice>

        {!sharingAllowed && (
          <Alert tone="warning" title="Sharing with providers is off">
            <p className="leading-relaxed">
              You can upload and view reports normally, but sharing a report with a hospital
              requires the provider-sharing consent.{" "}
              <a href="/patient/privacy" className="font-semibold underline underline-offset-2">
                Review consent settings
              </a>
              .
            </p>
          </Alert>
        )}
      </div>

      {loading && <SkeletonList count={3} />}

      {!loading && !!error && (
        <ErrorState
          title="We could not load your reports"
          description={error instanceof Error ? error.message : "Something went wrong."}
          onRetry={load}
        />
      )}

      {!loading && !error && reports && reports.length === 0 && (
        <Card>
          <CardBody className="flex flex-col items-center py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-100 text-navy-500">
              <FileText className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-navy-900">No reports uploaded yet</h2>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-navy-600">
              Upload a PDF, JPG or PNG and we will lay out the values it contains, keeping them
              separate from any explanation.
            </p>
            <Button className="mt-5" onClick={() => setUploadOpen(true)} iconLeft={<FileUp className="h-4 w-4" aria-hidden="true" />}>
              Upload your first report
            </Button>
          </CardBody>
        </Card>
      )}

      {!loading && !error && reports && reports.length > 0 && (
        <div className="space-y-6">
          {reports.map((report) => (
            <Card key={report.id}>
              <CardHeader
                title={report.title}
                description={
                  <>
                    {report.fileName} · {report.type.replace(/_/g, " ").toLowerCase()} ·{" "}
                    {formatBytes(report.fileSize)} · uploaded {formatDateTime(report.uploadedAt)}
                  </>
                }
                actions={
                  <div className="flex flex-wrap gap-2">
                    {report.sharedWithProvider ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy === report.id}
                        onClick={() => void onUnshare(report)}
                        iconLeft={<Unlink className="h-4 w-4" aria-hidden="true" />}
                      >
                        Withdraw sharing
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!sharingAllowed || busy === report.id}
                        title={
                          sharingAllowed
                            ? "Share this report with a hospital"
                            : "Grant the provider-sharing consent first"
                        }
                        onClick={() => setShareDialogReport(report)}
                        iconLeft={<Link2 className="h-4 w-4" aria-hidden="true" />}
                      >
                        Share with provider
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy === report.id}
                      onClick={() => setRemoveTarget(report)}
                      iconLeft={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                    >
                      Remove
                    </Button>
                  </div>
                }
              />

              <CardBody className="space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-navy-200 bg-navy-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-navy-700">
                    {report.status.replace(/_/g, " ").toLowerCase()}
                  </span>
                  {report.demoData && (
                    <Badge tone="amber">Demonstration record</Badge>
                  )}
                  {report.sharedWithProvider && (
                    <Badge tone="azure">
                      Shared with {hospitals.find((h) => h.id === report.sharedHospitalId)?.name ?? "a provider"}
                    </Badge>
                  )}
                </div>

                {/* Processing issues — surfaced honestly */}
                {report.extraction?.issues.map((issue) => (
                  <Alert
                    key={issue.id}
                    tone={issue.severity === "WARNING" ? "warning" : "info"}
                    title={issue.severity === "WARNING" ? "We could not read this document reliably" : "Processing note"}
                  >
                    <p className="leading-relaxed">{issue.message}</p>
                  </Alert>
                ))}

                {/* Extracted values — raw, separate from any explanation */}
                {report.extraction && report.extraction.values.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                      Extracted values
                    </h4>
                    <div className="mt-2 overflow-hidden rounded-xl border border-navy-100">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-navy-100 bg-surface-subtle">
                            <th scope="col" className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-navy-500">
                              Test
                            </th>
                            <th scope="col" className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-navy-500">
                              Value
                            </th>
                            <th scope="col" className="hidden px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-navy-500 sm:table-cell">
                              Reference range
                            </th>
                            <th scope="col" className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-navy-500">
                              Flag
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.extraction.values.map((value) => {
                            const flag = FLAG_STYLES[value.flag ?? "UNDETERMINED"];
                            return (
                              <tr key={value.id} className="border-b border-navy-100 last:border-0">
                                <td className="px-4 py-3 font-medium text-navy-900">{value.name}</td>
                                <td className="px-4 py-3 text-navy-800">
                                  {value.value ?? (
                                    <span className="text-navy-400">Not extracted</span>
                                  )}
                                  {value.unit ? <span className="ml-1 text-xs text-navy-500">{value.unit}</span> : null}
                                </td>
                                <td className="hidden px-4 py-3 text-navy-600 sm:table-cell">
                                  {value.referenceRange ?? (
                                    <span className="text-navy-400">Not printed on the source</span>
                                  )}
                                </td>
                                <td className="px-4 py-3">
                                  <span className={cn("inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold", flag.className)}>
                                    {flag.label}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-navy-500">
                      Reference ranges are reproduced exactly as printed on the source document.
                      Where a document does not print one, we leave it blank rather than guessing.
                    </p>
                  </div>
                )}

                {/* Observations */}
                {report.extraction && report.extraction.observations.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-navy-500">
                      Document observations
                    </h4>
                    <ul className="mt-2 space-y-2">
                      {report.extraction.observations.map((observation) => (
                        <li key={observation.id} className="rounded-xl border border-navy-100 p-3">
                          <p className="text-sm font-semibold text-navy-900">{observation.label}</p>
                          <p className="mt-1 text-sm leading-relaxed text-navy-700">{observation.text}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* AI summary — clearly separated and attributed */}
                {report.aiSummary && (
                  <div className="rounded-xl border border-azure-200 bg-azure-50 p-4">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-azure-800">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      AI-generated explanation — informational, not a diagnosis
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-navy-800">{report.aiSummary}</p>
                  </div>
                )}

                {report.extraction && report.extraction.values.length === 0 && !report.aiSummary && (
                  <p className="text-sm text-navy-600">
                    No values were extracted from this document. If you have a clearer copy,
                    uploading it may produce a better result — or a professional can review it for
                    you.
                  </p>
                )}
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      {/* Upload dialog */}
      <Dialog
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload a medical report"
        description="PDF, JPG or PNG, up to 10 MB. Your file is never made public."
        busy={uploadProgress !== null}
        footer={
          <>
            <Button variant="outline" onClick={() => setUploadOpen(false)} disabled={uploadProgress !== null}>
              Cancel
            </Button>
            <Button
              onClick={() => void handleSubmit(onUpload)()}
              loading={isSubmitting || uploadProgress !== null}
              loadingText="Uploading…"
            >
              Upload
            </Button>
          </>
        }
      >
        <form className="space-y-5" onSubmit={(event) => event.preventDefault()}>
          <FormField label="Report title" htmlFor="report-title" required error={errors.title?.message}>
            <Input
              id="report-title"
              placeholder="e.g. Complete Blood Count — Thyrocare"
              hasError={!!errors.title}
              {...register("title")}
            />
          </FormField>

          <FormField label="Report type" htmlFor="report-type" required error={errors.type?.message}>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select
                  id="report-type"
                  value={field.value}
                  onChange={field.onChange}
                  hasError={!!errors.type}
                >
                  {REPORT_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </Select>
              )}
            />
          </FormField>

          <FormField
            label="Choose a file"
            htmlFor="report-file"
            required
            error={fileError ?? undefined}
            hint="Supported formats: PDF, JPG, PNG. Maximum size 10 MB."
          >
            <input
              id="report-file"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(event) => {
                onFileChange(event.target.files);
                event.target.value = "";
              }}
              className="block w-full cursor-pointer rounded-xl border border-dashed border-navy-300 bg-white px-4 py-3 text-sm text-navy-700 file:mr-4 file:rounded-lg file:border-0 file:bg-navy-50 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-navy-800 hover:file:bg-navy-100"
            />
          </FormField>

          {selectedFile && (
            <div className="rounded-xl border border-navy-200 bg-surface-subtle p-3 text-sm text-navy-700">
              <p className="font-medium">{selectedFile.name}</p>
              <p className="text-xs text-navy-500">{formatBytes(selectedFile.size)}</p>
            </div>
          )}

          {uploadProgress !== null && (
            <Progress value={uploadProgress} label="Uploading" />
          )}
        </form>
      </Dialog>

      {/* Share dialog */}
      <Dialog
        open={shareDialogReport !== null}
        onClose={() => setShareDialogReport(null)}
        title="Share this report with a hospital"
        description="Sharing requires your consent, which you granted on the Privacy and Consent page. You can withdraw it at any time."
        busy={busy !== null}
        footer={
          <Button variant="outline" onClick={() => setShareDialogReport(null)}>
            Cancel
          </Button>
        }
      >
        {shareDialogReport && (
          <ul className="space-y-2">
            {hospitals.map((hospital) => (
              <li key={hospital.id}>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void onShare(shareDialogReport, hospital.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-navy-200 p-3.5 text-left transition-colors hover:border-brand-300 hover:bg-brand-50 disabled:opacity-60"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-navy-900">
                      {hospital.name}
                    </span>
                    <span className="block text-xs text-navy-500">{hospital.locality}, Hyderabad</span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-brand-700">Share</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Dialog>

      {/* Remove confirmation */}
      <Dialog
        open={removeTarget !== null}
        onClose={() => setRemoveTarget(null)}
        title="Remove this report?"
        description="The document and any values extracted from it will be deleted from your records."
        size="sm"
        busy={busy !== null}
        footer={
          <>
            <Button variant="outline" onClick={() => setRemoveTarget(null)}>
              Keep report
            </Button>
            <Button
              variant="danger"
              loading={busy === removeTarget?.id}
              onClick={() => removeTarget && void onRemove(removeTarget)}
            >
              Remove report
            </Button>
          </>
        }
      >
        <p className="text-sm text-navy-700">
          {removeTarget?.title} — {removeTarget?.fileName}
        </p>
      </Dialog>
    </div>
  );
}
