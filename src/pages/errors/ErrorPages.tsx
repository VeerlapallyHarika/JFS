import { Link } from "react-router-dom";
import { Compass, Home, Lock } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { Button } from "@/components/ui";

/** Friendly 404 page. */
export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-surface-subtle">
      <header className="border-b border-navy-100 bg-white">
        <div className="container-page flex h-16 items-center">
          <Logo size="sm" />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="w-full max-w-md text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-100 text-navy-500">
            <Compass className="h-8 w-8" aria-hidden="true" />
          </div>
          <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-brand-700">404</p>
          <h1 className="mt-2 text-2xl font-bold text-navy-900">We could not find that page</h1>
          <p className="mt-3 text-sm leading-relaxed text-navy-600">
            The link may be out of date, or the page may have moved. You can head back home or
            continue to the hospital directory.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/">
              <Button iconLeft={<Home className="h-4 w-4" aria-hidden="true" />}>Back to home</Button>
            </Link>
            <Link to="/hospitals">
              <Button variant="outline">Find hospitals</Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

/** Friendly unauthorised page shown when a role guard blocks access. */
export function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col bg-surface-subtle">
      <header className="border-b border-navy-100 bg-white">
        <div className="container-page flex h-16 items-center">
          <Logo size="sm" />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="w-full max-w-md text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <Lock className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-6 text-2xl font-bold text-navy-900">You do not have access to this area</h1>
          <p className="mt-3 text-sm leading-relaxed text-navy-600">
            This section is limited to a specific role. If you believe you should have access,
            your organisation's administrator can review your account permissions.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/">
              <Button>Back to home</Button>
            </Link>
            <Link to="/signin">
              <Button variant="outline">Use a different account</Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
