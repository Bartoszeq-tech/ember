import { formatTime } from "./due-time";

// A calendar day (YYYY-MM-DD) with an optional time (24-hour HH:MM), the same for everyone whatever their timezone
export type DateValue = { date: string; time?: string };

// A Date as the YYYY-MM-DD calendar day it falls on locally
export const toDay = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");

// A YYYY-MM-DD day as local midnight; never parsed as UTC, which would shift it a day west of Greenwich
export const fromDay = (day: string) => {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year!, month! - 1, date);
};

export const localDay = (offset = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return toDay(date);
};

const DAY_MS = 24 * 60 * 60 * 1000;

// "Today", "Tomorrow", "in 5 days", "3 days ago"; Math.round absorbs daylight-saving hours
export function relativeDay(day: string) {
  const days = Math.round((fromDay(day).getTime() - fromDay(localDay()).getTime()) / DAY_MS);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}

// Orders dates as plain strings; a day without a time sorts after that day's times (a card is due by its end)
export const dueKey = ({ date, time }: DateValue) => `${date}T${time ?? "24:00"}`;

export function formatDay(date: string) {
  const day = fromDay(date);
  const sameYear = day.getFullYear() === new Date().getFullYear();
  return day.toLocaleDateString("en", { month: "short", day: "numeric", year: sameYear ? undefined : "numeric" });
}

// "Jan 31", or "Jan 31, 5:30 PM" with a time
export const formatDue = ({ date, time }: DateValue) => (time ? `${formatDay(date)}, ${formatTime(time)}` : formatDay(date));
