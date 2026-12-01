import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { Button } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/cn";
import { ROLE_HOME_PATH } from "@/lib/navigation";
import { EMERGENCY_NUMBER, IS_MOCK, SHOW_DEMO_BADGES } from "@/config/env";
import { MedicalDisclaimer } from "@/components/common/Notices";

const PUBLIC_LINKS = [
  { label: "How It Works", path: "/how-it-works" },
  { label: "AI Health Assessment", path: "/assessment" },
  { label: "Find Hospitals", path: "/hospitals" },
  { label: "Find Doctors", path: "/doctors" },
];

/** Layout for unauthenticated marketing and discovery pages. */
export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function handleSignOut() {
    logout();
    navigate("/");
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-navy-900 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-navy-100 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Logo />

          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {PUBLIC_LINKS.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                className={({ isActive }) =>
                  cn(
                    "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-brand-50 text-brand-800"
                      : "text-navy-600 hover:bg-navy-50 hover:text-navy-900",
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            {user ? (
              <>
                <Button variant="outline" size="sm" onClick={() => navigate(ROLE_HOME_PATH[user.role])}>
                  Go to dashboard
                </Button>
                <Button variant="ghost" size="sm" onClick={handleSignOut}>
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/signin"
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-navy-700 transition-colors hover:bg-navy-50"
                >
                  Sign in
                </Link>
                <Button size="sm" onClick={() => navigate("/signup")}>
                  Create account
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            className="rounded-lg p-2 text-navy-700 hover:bg-navy-100 lg:hidden"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>

        {mobileOpen && (
          <nav
            id="mobile-nav"
            aria-label="Mobile"
            className="border-t border-navy-100 bg-white px-4 pb-4 pt-2 lg:hidden"
          >
            <ul className="space-y-1">
              {PUBLIC_LINKS.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-lg px-3 py-2.5 text-sm font-medium text-navy-700 hover:bg-navy-50"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-col gap-2 border-t border-navy-100 pt-3">
              {user ? (
                <>
                  <Button
                    fullWidth
                    variant="outline"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate(ROLE_HOME_PATH[user.role]);
                    }}
                  >
                    Go to dashboard
                  </Button>
                  <Button
                    fullWidth
                    variant="ghost"
                    onClick={() => {
                      setMobileOpen(false);
                      handleSignOut();
                    }}
                  >
                    Sign out
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    fullWidth
                    variant="outline"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate("/signin");
                    }}
                  >
                    Sign in
                  </Button>
                  <Button
                    fullWidth
                    onClick={() => {
                      setMobileOpen(false);
                      navigate("/signup");
                    }}
                  >
                    Create account
                  </Button>
                </>
              )}
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1" key={location.pathname}>
        <Outlet />
      </main>

      <footer className="border-t border-navy-100 bg-surface-subtle">
        <div className="container-page py-12">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <Logo size="sm" />
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-navy-600">
                Helping you understand health information, explore appropriate next steps, and
                connect with healthcare providers through a secure, patient-focused platform.
              </p>
            </div>

            <div>
              <h2 className="text-sm font-semibold text-navy-900">Platform</h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {PUBLIC_LINKS.map((link) => (
                  <li key={link.path}>
                    <Link to={link.path} className="text-navy-600 transition-colors hover:text-brand-700">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-sm font-semibold text-navy-900">Account</h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link to="/signin" className="text-navy-600 transition-colors hover:text-brand-700">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link to="/signup" className="text-navy-600 transition-colors hover:text-brand-700">
                    Create account
                  </Link>
                </li>
                <li>
                  <Link to="/patient/privacy" className="text-navy-600 transition-colors hover:text-brand-700">
                    Privacy and consent
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-sm font-semibold text-navy-900">Safety</h2>
              <p className="mt-4 text-sm leading-relaxed text-navy-600">
                In an emergency, call <strong className="text-navy-900">{EMERGENCY_NUMBER}</strong>{" "}
                or go to the nearest emergency department. Do not rely on an online tool for
                emergencies.
              </p>
              <p className="mt-3 text-xs leading-relaxed text-navy-500">
                MediBridge AI provides informational guidance only and is not a substitute for
                professional medical care, diagnosis or treatment.
              </p>
            </div>
          </div>

          <div className="mt-10 border-t border-navy-200 pt-6">
            <MedicalDisclaimer className="border-0 bg-transparent p-0" />
            <p className="mt-6 text-xs text-navy-500">
              © {new Date().getFullYear()} MediBridge AI. Demonstration build for product
              evaluation.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
