import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  BellOff,
  CalendarCheck,
  CalendarClock,
  CheckCheck,
  Info,
  ShieldAlert,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  ErrorState,
  SkeletonList,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { notificationService } from "@/services";
import type { AppNotification, DeliveryChannel, DeliveryStatus, NotificationCategory } from "@/types";
import { cn } from "@/lib/cn";
import { formatRelativeTime } from "@/lib/format";

const CATEGORY_META: Record<NotificationCategory, { icon: typeof Bell; label: string }> = {
  BOOKING_CONFIRMATION: { icon: CalendarCheck, label: "Booking" },
  APPOINTMENT_REMINDER: { icon: CalendarClock, label: "Reminder" },
  CANCELLATION: { icon: XCircle, label: "Cancellation" },
  RESCHEDULE: { icon: CalendarClock, label: "Reschedule" },
  WAITLIST_OFFER: { icon: Bell, label: "Waitlist" },
  PROVIDER_ERROR: { icon: TriangleAlert, label: "Provider" },
  SECURITY: { icon: ShieldAlert, label: "Security" },
  ASSESSMENT: { icon: Info, label: "Assessment" },
};

const DELIVERY_LABELS: Record<DeliveryStatus, { label: string; className: string }> = {
  QUEUED: { label: "Queued", className: "border-navy-200 bg-navy-50 text-navy-600" },
  DELIVERED: { label: "Delivered", className: "border-brand-200 bg-brand-50 text-brand-800" },
  FAILED: { label: "Delivery failed", className: "border-red-200 bg-red-50 text-red-800" },
  NOT_APPLICABLE: { label: "Not applicable", className: "border-navy-100 bg-white text-navy-400" },
};

const CHANNEL_LABELS: Record<DeliveryChannel, string> = {
  IN_APP: "In app",
  EMAIL: "Email",
  SMS: "SMS",
};

/**
 * Notification centre.
 *
 * Delivery statuses come from the backend. When the backend has not reported a
 * delivery, the channel stays "Queued" or "Not applicable" — the UI never
 * claims an email or SMS arrived on its own.
 */
export function NotificationsPage() {
  const [notifications, setNotifications] = useState<AppNotification[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [showRead, setShowRead] = useState(true);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    notificationService
      .getMyNotifications()
      .then((data) => {
        if (!cancelled) setNotifications(data);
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

  async function markRead(id: string) {
    setNotifications((current) =>
      (current ?? []).map((n) => (n.id === id ? { ...n, read: true } : n)),
    );
    try {
      await notificationService.markNotificationRead(id);
    } catch {
      // Non-critical; reload to re-sync with the authoritative state.
      load();
    }
  }

  async function markAllRead() {
    setBusy(true);
    try {
      await notificationService.markAllNotificationsRead();
      setNotifications((current) => (current ?? []).map((n) => ({ ...n, read: true })));
    } catch {
      load();
    } finally {
      setBusy(false);
    }
  }

  const unreadCount = (notifications ?? []).filter((n) => !n.read).length;
  const visible = (notifications ?? []).filter((n) => showRead || !n.read);

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Booking updates, appointment reminders, waitlist offers and security notices."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowRead((current) => !current)}
            >
              {showRead ? "Hide read" : "Show read"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={unreadCount === 0 || busy}
              loading={busy}
              onClick={() => void markAllRead()}
              iconLeft={<CheckCheck className="h-4 w-4" aria-hidden="true" />}
            >
              Mark all read
            </Button>
          </div>
        }
      />

      {loading && <SkeletonList count={4} />}

      {!loading && !!error && (
        <ErrorState
          title="We could not load your notifications"
          description={error instanceof Error ? error.message : "Something went wrong."}
          onRetry={load}
        />
      )}

      {!loading && !error && notifications && notifications.length === 0 && (
        <EmptyState
          icon={<BellOff className="h-6 w-6" aria-hidden="true" />}
          title="No notifications yet"
          description="Booking confirmations, reminders and waitlist offers will appear here."
        />
      )}

      {!loading && !error && notifications && notifications.length > 0 && visible.length === 0 && (
        <EmptyState
          icon={<BellOff className="h-6 w-6" aria-hidden="true" />}
          title="Nothing unread"
          description="You are all caught up. Turn on “Show read” to review earlier messages."
          action={
            <Button variant="outline" onClick={() => setShowRead(true)}>
              Show read notifications
            </Button>
          }
        />
      )}

      {!loading && !error && visible.length > 0 && (
        <ul className="space-y-3">
          {visible.map((notification) => {
            const meta = CATEGORY_META[notification.category];
            const card = (
                  <Card
                    className={cn(
                      "card-hover",
                      !notification.read && "border-l-4 border-l-brand-500",
                    )}
                  >
                    <CardBody className="flex items-start gap-4">
                      <span
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                          notification.read
                            ? "bg-navy-50 text-navy-500"
                            : "bg-brand-50 text-brand-700",
                        )}
                      >
                        <meta.icon className="h-5 w-5" aria-hidden="true" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2
                            className={cn(
                              "text-sm",
                              notification.read
                                ? "font-medium text-navy-700"
                                : "font-semibold text-navy-900",
                            )}
                          >
                            {notification.title}
                          </h2>
                          <Badge tone="neutral">{meta.label}</Badge>
                          {!notification.read && <Badge tone="brand">Unread</Badge>}
                          {notification.demoData && <Badge tone="amber">Demo</Badge>}
                        </div>

                        <p className="mt-1.5 text-sm leading-relaxed text-navy-600">
                          {notification.body}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="text-xs text-navy-500">
                            {formatRelativeTime(notification.createdAt)}
                          </span>
                          <span aria-hidden="true" className="text-navy-300">
                            ·
                          </span>
                          {notification.channels.map((channel) => {
                            const status = DELIVERY_LABELS[channel.status];
                            return (
                              <span
                                key={channel.channel}
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
                                  status.className,
                                )}
                              >
                                {CHANNEL_LABELS[channel.channel]}: {status.label}
                              </span>
                            );
                          })}
                        </div>

                        {!notification.read && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="mt-2"
                            onClick={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              void markRead(notification.id);
                            }}
                          >
                            Mark as read
                          </Button>
                        )}
                      </div>
                    </CardBody>
                  </Card>
            );
            return (
              <li key={notification.id}>
                {notification.linkTo ? (
                  <Link to={notification.linkTo} className="block">
                    {card}
                  </Link>
                ) : (
                  <div className="block">{card}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-6 text-xs leading-relaxed text-navy-500">
        Email and SMS delivery statuses are reported by the backend. A status of “Queued” means
        the message has been accepted for delivery but not yet confirmed as sent — we never claim
        a message arrived before that.
      </p>
    </div>
  );
}
