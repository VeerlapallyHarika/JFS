import type { ReactNode } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Inbox,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "./Button";

/* ------------------------------------------------------------------ */
/* Alert                                                               */
/* ------------------------------------------------------------------ */

type AlertTone = "info" | "success" | "warning" | "danger" | "emergency";

const ALERT_STYLES: Record<AlertTone, { icon: typeof Info; classes: string }> = {
  info: { icon: Info, classes: "border-azure-200 bg-azure-50 text-azure-900" },
  success: { icon: CheckCircle2, classes: "border-brand-200 bg-brand-50 text-brand-900" },
  warning: { icon: AlertTriangle, classes: "border-amber-200 bg-amber-50 text-amber-900" },
  danger: { icon: AlertCircle, classes: "border-red-200 bg-red-50 text-red-900" },
  emergency: {
    icon: ShieldAlert,
    classes: "border-red-300 bg-red-600 text-white",
  },
};

export interface AlertProps {
  tone?: AlertTone;
  title?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
  /** Force live announcement for time-critical guidance. */
  assertive?: boolean;
}

export function Alert({
  tone = "info",
  title,
  children,
  actions,
  className,
  assertive,
}: AlertProps) {
  const { icon: Icon, classes } = ALERT_STYLES[tone];
  return (
    <div
      role={tone === "emergency" || tone === "danger" ? "alert" : "status"}
      aria-live={assertive || tone === "emergency" || tone === "danger" ? "assertive" : "polite"}
      className={cn("flex items-start gap-3 rounded-xl border p-4", classes, className)}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="text-sm font-semibold">{title}</p>}
        <div className={cn("text-sm", title && "mt-1")}>{children}</div>
        {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Empty / error / loading states                                      */
/* ------------------------------------------------------------------ */

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-navy-200 bg-surface-subtle px-6 py-12 text-center",
        className,
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-100 text-navy-500">
        {icon ?? <Inbox className="h-6 w-6" aria-hidden="true" />}
      </div>
      <h3 className="mt-4 text-base font-semibold text-navy-900">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-navy-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  description?: ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title = "Something went wrong",
  description = "We could not load this content. Please try again.",
  onRetry,
  retryLabel = "Try again",
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center",
        className,
      )}
    >
      <AlertCircle className="h-8 w-8 text-red-600" aria-hidden="true" />
      <h3 className="mt-3 text-base font-semibold text-red-900">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-red-800">{description}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry} iconLeft={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Skeletons                                                           */
/* ------------------------------------------------------------------ */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-lg", className)} aria-hidden="true" />;
}

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="card p-5" aria-hidden="true">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        {Array.from({ length: lines }).map((_, index) => (
          <Skeleton key={index} className={cn("h-3", index === lines - 1 ? "w-1/2" : "w-full")} />
        ))}
      </div>
    </div>
  );
}

export function SkeletonList({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <Skeleton key={index} className="h-20 w-full rounded-2xl" />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Progress                                                            */
/* ------------------------------------------------------------------ */

export interface ProgressProps {
  /** 0–100. Omit for an indeterminate bar. */
  value?: number;
  label: string;
  className?: string;
}

export function Progress({ value, label, className }: ProgressProps) {
  const indeterminate = value === undefined;
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between text-xs font-medium text-navy-600">
        <span>{label}</span>
        {!indeterminate && <span>{Math.round(value)}%</span>}
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={indeterminate ? undefined : 0}
        aria-valuemax={indeterminate ? undefined : 100}
        aria-valuenow={indeterminate ? undefined : Math.round(value)}
        className="h-2 w-full overflow-hidden rounded-full bg-navy-100"
      >
        {indeterminate ? (
          <div className="h-full w-1/3 animate-pulse rounded-full gradient-brand" />
        ) : (
          <div
            className="h-full rounded-full gradient-brand transition-[width] duration-500 ease-out"
            style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
          />
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pagination                                                          */
/* ------------------------------------------------------------------ */

export interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({ page, totalPages, total, onPageChange, className }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter((p) => {
    if (p === 1 || p === totalPages) return true;
    return Math.abs(p - page) <= 1;
  });

  const items: Array<number | "gap"> = [];
  pages.forEach((p, index) => {
    if (index > 0 && p - (pages[index - 1] as number) > 1) items.push("gap");
    items.push(p);
  });

  return (
    <nav
      aria-label="Pagination"
      className={cn("flex flex-col items-center justify-between gap-3 sm:flex-row", className)}
    >
      <p className="text-sm text-navy-500">
        Showing page {page} of {totalPages} · {total} result{total === 1 ? "" : "s"}
      </p>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        {items.map((item, index) =>
          item === "gap" ? (
            <span key={`gap-${index}`} className="px-1.5 text-navy-400" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={item === page ? "page" : undefined}
              className={cn(
                "h-9 min-w-[2.25rem] rounded-lg px-2 text-sm font-semibold transition-colors",
                item === page
                  ? "bg-navy-900 text-white"
                  : "text-navy-700 hover:bg-navy-100",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-1",
              )}
            >
              {item}
            </button>
          ),
        )}
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
