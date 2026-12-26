import type { RouterOutputs } from "@/trpc/types";

export type ActivityEvent = RouterOutputs["activity"]["list"]["items"][number];
export type EntityRef = { type: string; id: string | null; label: string | null };

const RUN_WINDOW_MS = 30 * 60 * 1000;
const RECENT_MS = 6 * 60 * 60 * 1000;
const MAX_LISTED_VALUES = 6;

const dayFormat = new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit" });
export const fullFormat = new Intl.DateTimeFormat("en", { dateStyle: "full", timeStyle: "medium" });
const relativeFormat = new Intl.RelativeTimeFormat("en", { numeric: "auto", style: "short" });

export function dayLabel(date: Date) {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return dayFormat.format(date);
}

export function timeLabel(date: Date) {
  const elapsed = Date.now() - date.getTime();
  if (elapsed < 60 * 1000) return "just now";
  if (elapsed < 60 * 60 * 1000) return relativeFormat.format(-Math.round(elapsed / 60000), "minute");
  if (elapsed < RECENT_MS) return relativeFormat.format(-Math.round(elapsed / 3600000), "hour");
  return timeFormat.format(date);
}

export const clockTime = (date: Date) => timeFormat.format(date);

export function isEntityRef(value: unknown): value is EntityRef {
  return !!value && typeof value === "object" && "type" in value && "id" in value;
}

export function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "empty";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.length ? value.map(formatValue).join(", ") : "none";
  return String(value);
}

export function listValues(values: unknown[]) {
  const shown = values.slice(0, MAX_LISTED_VALUES).map(formatValue).join(", ");
  return values.length > MAX_LISTED_VALUES ? `${shown} +${values.length - MAX_LISTED_VALUES} more` : shown;
}

const failureReasons: Record<string, string> = {
  INVALID_USERNAME_OR_PASSWORD: "wrong username or password",
  INVALID_EMAIL_OR_PASSWORD: "wrong email or password",
  ACCOUNT_SUSPENDED: "account is suspended",
  signup_disabled: "no account for that email",
  email_not_verified: "email not verified",
  account_not_linked: "account not connected",
  access_denied: "cancelled",
  PASSWORD_SIGN_IN_DISABLED: "password sign-in is off",
  INVALID_CODE: "wrong code",
  INVALID_BACKUP_CODE: "wrong backup code",
  INVALID_TWO_FACTOR_COOKIE: "challenge expired",
  TOO_MANY_ATTEMPTS: "too many attempts",
};

export function describeFailure(reason: unknown) {
  if (typeof reason !== "string" || !reason) return null;
  return failureReasons[reason] ?? reason.toLowerCase().replaceAll("_", " ");
}

export type ActivityRun = { key: string; events: ActivityEvent[] };

function sameRun(a: ActivityEvent, b: ActivityEvent) {
  return (
    a.action === b.action &&
    a.actor.type === b.actor.type &&
    a.actor.id === b.actor.id &&
    a.target?.id === b.target?.id &&
    a.meta.part === b.meta.part &&
    // Each comment says something else
    a.meta.comment === b.meta.comment &&
    a.request?.ip === b.request?.ip &&
    a.changes.length === 0 &&
    b.changes.length === 0 &&
    Math.abs(Date.parse(a.at) - Date.parse(b.at)) <= RUN_WINDOW_MS
  );
}

// Repeats close together (a burst of failed sign-ins, a user signing in again and again) collapse into one row
export function groupActivity(events: ActivityEvent[]) {
  const days: { label: string; runs: ActivityRun[] }[] = [];
  for (const event of events) {
    const label = dayLabel(new Date(event.at));
    let day = days.at(-1);
    if (day?.label !== label) {
      day = { label, runs: [] };
      days.push(day);
    }
    const run = day.runs.at(-1);
    if (run && sameRun(run.events.at(-1)!, event)) {
      run.events.push(event);
    } else {
      day.runs.push({ key: event.id, events: [event] });
    }
  }
  return days;
}
