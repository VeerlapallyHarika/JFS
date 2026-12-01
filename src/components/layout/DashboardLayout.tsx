import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Bell, ChevronDown, LogOut, Menu, X } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { Badge } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { NAV_BY_ROLE, ROLE_HOME_PATH, ROLE_LABEL } from "@/lib/navigation";
import { cn } from "@/lib/cn";
import { IS_MOCK } from "@/config/env";
import { notificationService } from "@/services";

/**
 * Authenticated application shell.
 *
 * Navigation is rendered from the role's configuration only — a patient never
 * sees administrator links, and vice versa. This is a usability control; the
 * backend independently enforces every access decision.
 */
export function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  const sections = user ? NAV_BY_ROLE[user.role] : [];

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    notificationService
      .getMyNotifications()
      .then((list) => {
        if (!cancelled) setUnread(list.filter((n) => !n.read).length);
      })
      .catch(() => {
        /* badge is non-critical */
      });
    return () => {
      cancelled = true;
    };
  }, [user, location.pathname]);

  function handleSignOut() {
    logout();
    navigate("/");
  }

  if (!user) return null;

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center border-b border-navy-100 px-5">
        <Logo size="sm" />
      </div>

      <nav aria-label="Dashboard" className="flex-1 overflow-y-auto px-3 py-4 scrollbar-thin">
        {sections.map((section, index) => (
          <div key={section.label ?? index} className="mb-5">
            {section.label && (
              <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-navy-400">
                {section.label}
              </p>
            )}
            <ul className="space-y-1">
              {section.items.map((item) => (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    end={item.path === ROLE_HOME_PATH[user.role]}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
                        isActive
                          ? "bg-gradient-to-r from-brand-600 to-azure-600 text-white shadow-sm"
                          : "text-navy-700 hover:bg-navy-50",
                      )
                    }
                  >
                    <item.icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                    <span className="min-w-0 flex-1">{item.label}</span>
                    {item.path === "/patient/notifications" && unread > 0 && (
                      <span
                        className="rounded-full bg-red-100 px-1.5 py-0.5 text-xs font-bold text-red-700"
                        aria-label={`${unread} unread notifications`}
                      >
                        {unread}
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-navy-100 p-4">
        <div className="rounded-xl bg-navy-50 p-3">
          <p className="truncate text-sm font-semibold text-navy-900">{user.fullName}</p>
          <p className="mt-0.5 truncate text-xs text-navy-500">{ROLE_LABEL[user.role]}</p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-navy-600 transition-colors hover:bg-navy-50 hover:text-navy-900"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface-subtle">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-navy-900 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-navy-100 bg-white lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-navy-950/40"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute inset-y-0 left-0 w-80 max-w-[85vw] bg-white shadow-card-hover">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-4 rounded-lg p-1.5 text-navy-400 hover:bg-navy-100"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            {sidebar}
          </div>
        </div>
      )}

      <div className="lg:pl-72">
        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-navy-100 bg-white/90 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
              className="rounded-lg p-2 text-navy-700 hover:bg-navy-100 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="hidden min-w-0 lg:block">
              <p className="truncate text-sm font-semibold text-navy-900">
                {ROLE_LABEL[user.role]} workspace
              </p>
              {IS_MOCK && (
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-navy-500">
                  <Badge tone="amber">Demo mode</Badge>
                  <span className="truncate">Connected to bundled sample services</span>
                </p>
              )}
            </div>

            <div className="flex flex-1 items-center justify-end gap-2 lg:flex-none">
              <Link
                to={
                  user.role === "PATIENT"
                    ? "/patient/notifications"
                    : ROLE_HOME_PATH[user.role]
                }
                className="relative rounded-lg p-2 text-navy-600 transition-colors hover:bg-navy-50"
                aria-label={
                  user.role === "PATIENT"
                    ? `Notifications${unread > 0 ? `, ${unread} unread` : ""}`
                    : "Notifications"
                }
              >
                <Bell className="h-5 w-5" aria-hidden="true" />
                {user.role === "PATIENT" && unread > 0 && (
                  <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-red-500" aria-hidden="true" />
                )}
              </Link>

              <div className="hidden items-center gap-2 rounded-full border border-navy-200 py-1 pl-1 pr-3 sm:flex">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-azure-600 text-xs font-bold text-white">
                  {user.fullName
                    .split(" ")
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </span>
                <span className="max-w-[10rem] truncate text-sm font-medium text-navy-800">
                  {user.fullName}
                </span>
                <ChevronDown className="h-4 w-4 text-navy-400" aria-hidden="true" />
              </div>
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
