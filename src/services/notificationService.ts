import { http } from "./http";
import { IS_MOCK } from "@/config/env";
import type { AppNotification, NotificationPreferences } from "@/types";
import { db, delay, currentUserId, saveMockNotifications } from "./mock/db";

/**
 * Notification service.
 *
 * Delivery statuses come from the backend. When the backend has not confirmed
 * delivery, the channel status stays `QUEUED` or `NOT_APPLICABLE` — the UI
 * never claims an email or SMS was sent.
 */

export async function getMyNotifications(): Promise<AppNotification[]> {
  if (IS_MOCK) {
    await delay(280);
    return db.notifications.map((n) => ({ ...n }));
  }
  return http.get<AppNotification[]>("/notifications/me");
}

export async function markNotificationRead(id: string): Promise<void> {
  if (IS_MOCK) {
    await delay(150);
    const target = db.notifications.find((n) => n.id === id);
    if (target) {
      target.read = true;
      saveMockNotifications(db.notifications);
    }
    return;
  }
  return http.post<void>(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  if (IS_MOCK) {
    await delay(200);
    db.notifications.forEach((n) => {
      n.read = true;
    });
    saveMockNotifications(db.notifications);
    return;
  }
  return http.post<void>("/notifications/me/read-all");
}

export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  if (IS_MOCK) {
    await delay(240);
    return {
      ...db.notificationPreferences,
      categories: { ...db.notificationPreferences.categories },
    };
  }
  return http.get<NotificationPreferences>("/notifications/preferences");
}

export async function updateNotificationPreferences(
  prefs: NotificationPreferences,
): Promise<NotificationPreferences> {
  if (IS_MOCK) {
    await delay(350);
    db.notificationPreferences = { ...prefs, categories: { ...prefs.categories } };
    return {
      ...db.notificationPreferences,
      categories: { ...db.notificationPreferences.categories },
    };
  }
  return http.put<NotificationPreferences>("/notifications/preferences", prefs);
}

export const unreadCount = (): number => db.notifications.filter((n) => !n.read).length;
