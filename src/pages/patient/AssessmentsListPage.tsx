import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpenCheck, ChevronRight, HeartPulse } from "lucide-react";
import { Button, Card, CardBody, EmptyState, ErrorState, SkeletonList } from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { OutcomeBadge } from "@/components/common/OutcomeBadge";
import { assessmentService } from "@/services";
import type { Assessment } from "@/types";
import { formatDateTime } from "@/lib/format";

export function AssessmentsListPage() {
  const [assessments, setAssessments] = useState<Assessment[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    assessmentService
      .getMyAssessments()
      .then((data) => {
        if (!cancelled) setAssessments(data);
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

  return (
    <div>
      <PageHeader
        title="My health assessments"
        description="Every assessment you have completed, with the next step it recommended."
        actions={
          <Link to="/patient/assessments/new">
            <Button iconLeft={<HeartPulse className="h-4 w-4" aria-hidden="true" />}>
              Start new assessment
            </Button>
          </Link>
        }
      />

      {loading && <SkeletonList count={3} />}

      {!loading && !!error && (
        <ErrorState
          title="We could not load your assessments"
          description={error instanceof Error ? error.message : "Something went wrong."}
          onRetry={load}
        />
      )}

      {!loading && !error && assessments && assessments.length === 0 && (
        <EmptyState
          icon={<BookOpenCheck className="h-6 w-6" aria-hidden="true" />}
          title="You have not completed an assessment yet"
          description="An assessment helps you understand what you are experiencing and what the appropriate next step may be. It takes a few minutes and starts with an emergency check."
          action={
            <Link to="/patient/assessments/new">
              <Button>Start your first assessment</Button>
            </Link>
          }
        />
      )}

      {!loading && !error && assessments && assessments.length > 0 && (
        <ul className="space-y-4">
          {assessments.map((assessment) => (
            <li key={assessment.id}>
              <Link to={`/patient/assessments/${assessment.id}`}>
                <Card className="card-hover">
                  <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-navy-900">
                          {assessment.result?.headline ?? "Assessment in progress"}
                        </h2>
                        {assessment.result && <OutcomeBadge outcome={assessment.result.outcome} />}
                        {assessment.demoData && (
                          <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                            Demo services
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-sm text-navy-600">
                        {assessment.result?.summary ?? "This assessment has not finished yet."}
                      </p>
                      <p className="mt-2 text-xs text-navy-500">
                        Completed {formatDateTime(assessment.createdAt)} ·{" "}
                        {assessment.input.symptomCodes.length} symptom
                        {assessment.input.symptomCodes.length === 1 ? "" : "s"} reported ·{" "}
                        {assessment.input.reportIds.length} report
                        {assessment.input.reportIds.length === 1 ? "" : "s"} attached
                      </p>
                    </div>

                    <ChevronRight
                      className="h-5 w-5 shrink-0 text-navy-400"
                      aria-hidden="true"
                    />
                  </CardBody>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
