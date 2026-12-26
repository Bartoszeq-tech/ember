import type { FastifyBaseLogger } from "fastify";
import { DEFAULT_ASSIGNED_REMINDER, dueReminderAt, isTimeZone, readCardFeatures, REMINDER_OFFSETS, type CardFeatureValue } from "@ember/contracts";
import { BoardModel, CardModel, CardReminderModel, JobCursorModel, ListModel, ReminderSettingsModel } from "@ember/db";
import { NotFoundError } from "../../core/errors.js";
import { shutdownSignal } from "../../core/lifecycle.js";
import { deliverNotifications, enqueueNotification } from "../../core/notifications/index.js";
import { getBoardAccess } from "../boards/boards.access.js";
import { ACTIVE } from "../boards/content.service.js";

/**
 * Sends reminders. Moments before a due date aren't stored: every run works them out from the cards as they are,
 * so moving a date, assigning someone or finishing a card needs no bookkeeping. A run covers the time since the
 * previous one, remembered in the database, so nothing is lost while the API is down, and a date set too late for
 * a reminder doesn't send it after the fact.
 */
const INTERVAL_MS = 30_000;
// After a longer outage, older due date reminders are left out: they'd be about dates long gone
const MAX_CATCH_UP_MS = 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const CURSOR = "reminders";
// For people who haven't opened the app since their time zone is recorded
const SERVER_TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

type DueDate = CardFeatureValue<"dueDate">;
type Found = { cardId: string; userId: string; at: Date; automatic: boolean };

const toDay = (time: number) => new Date(time).toISOString().slice(0, 10);

// The same wording as on the card
function formatDue({ date, time }: DueDate) {
  return new Date(`${date}T${time ?? "00:00"}:00Z`).toLocaleString("en", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    ...(date.slice(0, 4) !== String(new Date().getFullYear()) && { year: "numeric" }),
    ...(time && { hour: "numeric", minute: "2-digit" }),
  });
}

// Reminders set some time before a due date, and automatic ones for assignees, that fall in (from, to]
async function findDueReminders(from: Date, to: Date): Promise<Found[]> {
  // A day of slack on both sides covers every time zone
  const cards = await CardModel.find(
    {
      ...ACTIVE,
      done: false,
      "features.dueDate.date": { $gte: toDay(from.getTime() - DAY_MS), $lte: toDay(to.getTime() + Math.max(...REMINDER_OFFSETS) * 60_000 + DAY_MS) },
    },
    "features.dueDate features.assignees",
  ).lean();
  if (!cards.length) return [];

  const reminders = await CardReminderModel.find({ card: { $in: cards.map((card) => card._id) }, before: { $ne: null } }).lean();
  const byCard = new Map<string, typeof reminders>();
  for (const reminder of reminders) {
    const key = String(reminder.card);
    byCard.set(key, [...(byCard.get(key) ?? []), reminder]);
  }
  const features = new Map(cards.map((card) => [String(card._id), readCardFeatures(card.features)]));
  const userIds = new Set([...reminders.map((reminder) => reminder.userId), ...[...features.values()].flatMap((entry) => entry.assignees ?? [])]);
  const settings = new Map((await ReminderSettingsModel.find({ userId: { $in: [...userIds] } }).lean()).map((entry) => [entry.userId, entry]));

  const found: Found[] = [];
  for (const [cardId, { dueDate, assignees = [] }] of features) {
    if (!dueDate) continue;
    const add = (userId: string, before: number, automatic: boolean) => {
      const timeZone = settings.get(userId)?.timeZone;
      const at = dueReminderAt(dueDate, before, timeZone && isTimeZone(timeZone) ? timeZone : SERVER_TIME_ZONE);
      if (at && at > from && at <= to) found.push({ cardId, userId, at, automatic });
    };
    // Ones set by hand go first: when both fall on the same moment only the first is sent
    for (const reminder of byCard.get(cardId) ?? []) add(reminder.userId, reminder.before!, false);
    for (const userId of assignees) {
      const own = settings.get(userId);
      const before = own?.assigned === undefined ? DEFAULT_ASSIGNED_REMINDER : own.assigned;
      if (before !== null) add(userId, before, true);
    }
  }
  return found;
}

async function canOpen(userId: string, boardId: string) {
  try {
    return (await getBoardAccess(userId, boardId)).role !== null;
  } catch (error) {
    if (error instanceof NotFoundError) return false;
    // Anything else is a hiccup: the run stops, and the next one tries again
    throw error;
  }
}

// Queues a reminder, unless the card was finished, archived or deleted, or the person can't open it anymore
async function queueReminder({ cardId, userId, at, automatic }: Found) {
  const card = await CardModel.findOne({ _id: cardId, done: false, ...ACTIVE }, "board list title features").lean();
  if (!card || !(await canOpen(userId, String(card.board)))) return;
  const [board, list] = await Promise.all([BoardModel.findById(card.board, "name").lean(), ListModel.findById(card.list, "name").lean()]);
  const { dueDate } = readCardFeatures(card.features);
  await enqueueNotification(userId, `reminder:${cardId}:${userId}:${at.toISOString()}`, {
    kind: "card-reminder",
    data: {
      cardId,
      boardId: String(card.board),
      // Titles can span lines, which an email subject can't
      title: card.title.replace(/\s+/g, " "),
      board: board?.name ?? "",
      list: list?.name ?? "",
      due: dueDate ? formatDue(dueDate) : null,
      automatic,
    },
  });
}

export async function queueReminders(now = new Date()) {
  const cursor = await JobCursorModel.findById(CURSOR).lean();
  const from = new Date(Math.max(cursor?.at.getTime() ?? now.getTime(), now.getTime() - MAX_CATCH_UP_MS));

  // Custom moments first, for the same reason as above. Each is deleted once it's safely queued
  const custom = await CardReminderModel.find({ at: { $ne: null, $lte: now } }).lean();
  for (const reminder of custom) {
    await queueReminder({ cardId: String(reminder.card), userId: reminder.userId, at: reminder.at!, automatic: false });
    await CardReminderModel.deleteOne({ _id: reminder._id });
  }
  for (const found of await findDueReminders(from, now)) {
    await queueReminder(found);
  }
  // Only moves on when everything above worked; a repeated run queues nothing twice
  await JobCursorModel.updateOne({ _id: CURSOR }, { $max: { at: now } }, { upsert: true });
}

export function startReminders(log: FastifyBaseLogger) {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    await queueReminders().catch((err) => log.error({ err }, "Could not queue reminders"));
    await deliverNotifications(log).catch((err) => log.error({ err }, "Could not deliver notifications"));
    running = false;
  };
  void run();
  const interval = setInterval(() => void run(), INTERVAL_MS);
  interval.unref();
  shutdownSignal.addEventListener("abort", () => clearInterval(interval));
}
