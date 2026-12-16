// Calendar days as local dates. Due dates are stored as "YYYY-MM-DD" keys, so days are compared by key

export const toKey = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");

export const fromKey = (key: string) => new Date(`${key}T00:00:00`);

export const today = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

export const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

// Moves by whole months, landing on the last day when the month is shorter (Jan 31 + 1 month = Feb 28)
export function addMonths(date: Date, months: number) {
  const first = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return new Date(first.getFullYear(), first.getMonth(), Math.min(date.getDate(), lastDay));
}

// Weeks start on Monday
export const startOfWeek = (date: Date) => addDays(date, -((date.getDay() + 6) % 7));
export const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
export const sameMonth = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

export const range = (start: Date, days: number) => Array.from({ length: days }, (_, index) => addDays(start, index));

// Every day shown in a month grid: whole weeks from the one holding the 1st to the one holding the last day
export function monthGrid(date: Date) {
  const first = startOfWeek(startOfMonth(date));
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const days = Math.round((startOfWeek(last).getTime() - first.getTime()) / 86_400_000) + 7;
  return range(first, days);
}

// English like the rest of the app, which formats every date with the "en" locale
const format = (date: Date, options: Intl.DateTimeFormatOptions) => date.toLocaleDateString("en", options);

export const formatMonth = (date: Date) => format(date, { month: "long", year: "numeric" });
export const formatWeekday = (date: Date, style: "short" | "long" = "short") => format(date, { weekday: style });
export const formatLongDay = (date: Date) => format(date, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
export const formatShortDay = (date: Date) => format(date, { month: "short", day: "numeric" });

export function formatWeek(start: Date) {
  const end = addDays(start, 6);
  const sameYear = start.getFullYear() === end.getFullYear();
  const from = format(start, { month: "short", day: "numeric", year: sameYear ? undefined : "numeric" });
  const to = format(end, { month: start.getMonth() === end.getMonth() ? undefined : "short", day: "numeric", year: "numeric" });
  return `${from} – ${to}`;
}
