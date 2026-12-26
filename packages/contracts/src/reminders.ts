import { z } from "zod";
import { objectId } from "./common.js";

const MINUTES_PER_DAY = 24 * 60;

// How long before a card is due a reminder can go out, in minutes
export const REMINDER_OFFSETS = [0, 15, 60, MINUTES_PER_DAY, 2 * MINUTES_PER_DAY, 7 * MINUTES_PER_DAY] as const;
export type ReminderOffset = (typeof REMINDER_OFFSETS)[number];

// When reminders go out on days without a time of their own
export const DAY_REMINDER_TIME = "09:00";
// For cards assigned to someone, until they choose otherwise in their account; null is off
export const DEFAULT_ASSIGNED_REMINDER: ReminderOffset | null = MINUTES_PER_DAY;
// One person's reminders on one card
export const MAX_REMINDERS_PER_CARD = 20;

const reminderOffset = z
  .number()
  .refine((value): value is ReminderOffset => (REMINDER_OFFSETS as readonly number[]).includes(value), "Pick one of the listed times");

export function isTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

// Either some time before the card is due, following the due date when it moves, or a moment of its own
export const addReminderInput = z.object({
  cardId: objectId,
  when: z.union([
    z.object({ before: reminderOffset }).strict(),
    z
      .object({ at: z.string().datetime() })
      .strict()
      .refine(({ at }) => Date.parse(at) > Date.now(), "Pick a time in the future"),
  ]),
});

export const updateReminderSettingsInput = z.object({
  assigned: reminderOffset.nullable().optional(),
  timeZone: z.string().max(64).refine(isTimeZone, "Unknown time zone").optional(),
});

export type AddReminderInput = z.infer<typeof addReminderInput>;
export type UpdateReminderSettingsInput = z.infer<typeof updateReminderSettingsInput>;

// Building a formatter is slow, and the scheduler needs the same few over and over
const formatters = new Map<string, Intl.DateTimeFormat>();

// How far a time zone's clocks are ahead of UTC at a moment, in milliseconds
function zoneOffset(instant: number, timeZone: string) {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    formatters.set(timeZone, formatter);
  }
  const parts = Object.fromEntries(formatter.formatToParts(instant).map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(parts.year!, parts.month! - 1, parts.day, parts.hour, parts.minute, parts.second) - instant;
}

/**
 * When a reminder set some time before a due date goes out. Due dates have no time zone, so the person's own
 * decides the moment. Whole days before keep the time of day, or use the morning when the card has none; so do
 * shorter offsets once a card loses its time. Null when the stored date isn't a real one.
 */
export function dueReminderAt(due: { date: string; time?: string }, before: number, timeZone: string): Date | null {
  const wholeDays = before % MINUTES_PER_DAY === 0;
  const days = wholeDays ? before / MINUTES_PER_DAY : 0;
  const wall = Date.parse(`${due.date}T${due.time ?? DAY_REMINDER_TIME}:00Z`) - days * MINUTES_PER_DAY * 60_000;
  if (Number.isNaN(wall)) return null;
  // The offset is looked up twice, as the first guess can land on the other side of a clock change
  const guess = wall - zoneOffset(wall, timeZone);
  const instant = wall - zoneOffset(guess, timeZone);
  return new Date(wholeDays || !due.time ? instant : instant - before * 60_000);
}
