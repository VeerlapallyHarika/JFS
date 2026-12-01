/**
 * Shared formatting helpers. Every date/time in the UI flows through these so
 * the application shows one consistent format.
 */

const DATE_TIME_FORMAT = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const TIME_FORMAT = new Intl.DateTimeFormat("en-IN", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

const LONG_DATE_FORMAT = new Intl.DateTimeFormat("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function toDate(value: string | number | Date): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** e.g. "12 Feb 2026" */
export function formatDate(value: string | number | Date | null | undefined): string {
  if (!value) return "—";
  const date = toDate(value);
  return date ? DATE_TIME_FORMAT.format(date) : "—";
}

/** e.g. "12 Feb 2026, 09:30 am" */
export function formatDateTime(value: string | number | Date | null | undefined): string {
  if (!value) return "—";
  const date = toDate(value);
  if (!date) return "—";
  return `${DATE_TIME_FORMAT.format(date)}, ${TIME_FORMAT.format(date).toLowerCase()}`;
}

/** e.g. "Monday, 12 February 2026" */
export function formatLongDate(value: string | number | Date | null | undefined): string {
  if (!value) return "—";
  const date = toDate(value);
  return date ? LONG_DATE_FORMAT.format(date) : "—";
}

/** e.g. "09:30 am" */
export function formatTime(value: string | number | Date | null | undefined): string {
  if (!value) return "—";
  const date = toDate(value);
  return date ? TIME_FORMAT.format(date).toLowerCase() : "—";
}

/** Relative time such as "3 hours ago" / "in 2 days"; falls back to a date past a week. */
export function formatRelativeTime(value: string | number | Date | null | undefined): string {
  if (!value) return "—";
  const date = toDate(value);
  if (!date) return "—";

  const diffMs = date.getTime() - Date.now();
  const abs = Math.abs(diffMs);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (abs < minute) return diffMs >= 0 ? "just now" : "just now";

  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (abs < hour) return rtf.format(Math.round(diffMs / minute), "minute");
  if (abs < day) return rtf.format(Math.round(diffMs / hour), "hour");
  if (abs < 7 * day) return rtf.format(Math.round(diffMs / day), "day");
  return formatDate(date);
}

/** ISO date (yyyy-mm-dd) for <input type="date"> values. */
export function toDateInputValue(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = toDate(value);
  if (!date) return "";
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Human readable file size. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** i;
  return `${value >= 10 || i === 0 ? Math.round(value) : value.toFixed(1)} ${units[i]}`;
}

/** "10 km", "850 m" — distance formatting for discovery results. */
export function formatDistance(km: number | null | undefined): string {
  if (km == null || !Number.isFinite(km)) return "Distance unknown";
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

/** INR-style currency formatting (never used to imply pricing guarantees). */
export function formatCurrency(amount: number | null | undefined, currency = "INR"): string {
  if (amount == null) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Mask a phone number for display when verification status is pending. */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return phone;
  return `${"*".repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}`;
}
