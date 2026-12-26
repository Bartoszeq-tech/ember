import { DEFAULT_ASSIGNED_REMINDER, MAX_REMINDERS_PER_CARD, type AddReminderInput, type UpdateReminderSettingsInput } from "@ember/contracts";
import { CardReminderModel, isDuplicateKeyError, ReminderSettingsModel } from "@ember/db";
import { InvalidOperationError } from "../../core/errors.js";
import { assertBoardRole } from "../boards/boards.access.js";
import { cardBoard, editableCardBoard } from "../boards/content.service.js";

// Reminders are personal: everyone who can open a card can set their own, and only they see them

export async function listReminders(userId: string, cardId: string) {
  await assertBoardRole(userId, await cardBoard(cardId), "observer");
  const reminders = await CardReminderModel.find({ card: cardId, userId }).sort({ at: 1, before: 1 }).lean();
  return reminders.map((reminder) => ({
    id: String(reminder._id),
    before: reminder.before ?? null,
    at: reminder.at?.toISOString() ?? null,
  }));
}

export async function addReminder(userId: string, { cardId, when }: AddReminderInput) {
  await assertBoardRole(userId, await editableCardBoard(cardId), "observer");
  if ((await CardReminderModel.countDocuments({ card: cardId, userId })) >= MAX_REMINDERS_PER_CARD) {
    throw new InvalidOperationError(`You can set at most ${MAX_REMINDERS_PER_CARD} reminders on a card`);
  }
  try {
    await CardReminderModel.create({ card: cardId, userId, ...("at" in when ? { at: new Date(when.at) } : { before: when.before }) });
  } catch (error) {
    // Already set, which is what was asked for
    if (!isDuplicateKeyError(error)) throw error;
  }
}

export async function removeReminder(userId: string, id: string) {
  await CardReminderModel.deleteOne({ _id: id, userId });
}

export async function getReminderSettings(userId: string) {
  const settings = await ReminderSettingsModel.findOne({ userId }).lean();
  return {
    assigned: settings?.assigned === undefined ? DEFAULT_ASSIGNED_REMINDER : settings.assigned,
    timeZone: settings?.timeZone ?? null,
  };
}

export async function updateReminderSettings(userId: string, changes: UpdateReminderSettingsInput) {
  await ReminderSettingsModel.updateOne({ userId }, { $set: changes }, { upsert: true, setDefaultsOnInsert: true });
}
