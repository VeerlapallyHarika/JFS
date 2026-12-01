import type { ReactNode } from "react";
import { EmptyState, ErrorState, SkeletonList } from "@/components/ui";
import { ApiRequestError } from "@/services";

export interface DataStateProps<T> {
  loading: boolean;
  error: unknown;
  data: T | null | undefined;
  onRetry?: () => void;
  /** Rendered when data is present. */
  children: (data: T) => ReactNode;
  /** Custom empty detection; defaults to empty arrays / null. */
  isEmpty?: (data: T) => boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  emptyIcon?: ReactNode;
  loadingFallback?: ReactNode;
  skeletonCount?: number;
}

function defaultIsEmpty(data: unknown): boolean {
  if (data == null) return true;
  if (Array.isArray(data)) return data.length === 0;
  return false;
}

/**
 * Uniform loading / error / empty / success wrapper.
 *
 * Every async surface in the app routes through this component so users get
 * consistent feedback for slow networks, API failures and empty datasets.
 */
export function DataState<T>({
  loading,
  error,
  data,
  onRetry,
  children,
  isEmpty = defaultIsEmpty,
  emptyTitle = "Nothing here yet",
  emptyDescription = "When there is something to show, it will appear here.",
  emptyAction,
  emptyIcon,
  loadingFallback,
  skeletonCount = 4,
}: DataStateProps<T>) {
  if (loading) {
    return <>{loadingFallback ?? <SkeletonList count={skeletonCount} />}</>;
  }

  if (error) {
    const message =
      error instanceof ApiRequestError
        ? error.message
        : error instanceof Error
          ? error.message
          : undefined;
    return (
      <ErrorState
        title="We could not load this"
        description={message ?? "An unexpected error occurred. Please try again."}
        onRetry={onRetry}
      />
    );
  }

  if (data === null || data === undefined || isEmpty(data)) {
    return (
      <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} icon={emptyIcon} />
    );
  }

  return <>{children(data)}</>;
}
