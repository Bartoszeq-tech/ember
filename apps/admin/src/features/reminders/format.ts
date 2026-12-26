import type { ReminderOffset } from "@ember/contracts";

const offsetLabels: Record<ReminderOffset, string> = {
  0: "When it's due",
  15: "15 minutes before",
  60: "1 hour before",
  1440: "1 day before",
  2880: "2 days before",
  10080: "1 week before",
};
export const offsetLabel = (before: number) => offsetLabels[before as ReminderOffset] ?? `${before} minutes before`;

// "Mon, Mar 3, 9:00 AM", in the reader's own time
export function formatMoment(at: Date) {
  const sameYear = at.getFullYear() === new Date().getFullYear();
  return at.toLocaleString("en", { weekday: "short", month: "short", day: "numeric", year: sameYear ? undefined : "numeric", hour: "numeric", minute: "2-digit" });
}

export const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
