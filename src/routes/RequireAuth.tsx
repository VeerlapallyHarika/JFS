import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import type { Role } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { ROLE_HOME_PATH } from "@/lib/navigation";
import { Card, SkeletonList } from "@/components/ui";

/**
 * Route guard.
 *
 * IMPORTANT: this is a UX affordance only. It prevents users from navigating
 * into screens that are not meant for them, but it is NOT a security control —
 * the Spring Boot backend must authorise every request independently.
 */
export function RequireAuth({
  children,
  allow,
}: {
  children: ReactNode;
  /** Restrict to specific roles. Omit to allow any authenticated user. */
  allow?: Role[];
}) {
  const { user, initialising } = useAuth();
  const location = useLocation();

  if (initialising) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <Card className="p-6">
          <p className="mb-4 text-sm text-navy-500">Restoring your session…</p>
          <SkeletonList count={3} />
        </Card>
      </div>
    );
  }

  if (!user) {
    // Preserve the intended destination so sign-in can return the user there.
    return <Navigate to="/signin" replace state={{ from: location.pathname + location.search }} />;
  }

  if (allow && !allow.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
}
