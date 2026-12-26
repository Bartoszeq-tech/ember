import { DEFAULT_ASSIGNED_REMINDER } from "@ember/contracts";
import { Schema, model, type InferSchemaType } from "mongoose";

// How someone wants to be reminded; a missing document means every setting is at its default
const reminderSettingsSchema = new Schema(
  {
    userId: { type: String, required: true },
    // Minutes before cards assigned to them are due, or null for no automatic reminders
    assigned: { type: Number, default: DEFAULT_ASSIGNED_REMINDER },
    // Where they last used the app, for turning due dates into moments
    timeZone: { type: String, default: null },
  },
  { timestamps: true },
);

reminderSettingsSchema.index({ userId: 1 }, { unique: true });

export type ReminderSettings = InferSchemaType<typeof reminderSettingsSchema>;
export const ReminderSettingsModel = model("ReminderSettings", reminderSettingsSchema);
