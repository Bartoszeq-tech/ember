import { Schema, model, type InferSchemaType } from "mongoose";

// A reminder someone set for themselves on a card. Exactly one of `before` and `at` is set
const cardReminderSchema = new Schema(
  {
    card: { type: Schema.Types.ObjectId, ref: "Card", required: true },
    userId: { type: String, required: true },
    // Minutes before the card is due; follows the due date, so it stays on the card
    before: { type: Number, default: null },
    // A moment of its own; deleted once it has gone out
    at: { type: Date, default: null },
  },
  { timestamps: true },
);

cardReminderSchema.index({ card: 1, userId: 1, before: 1, at: 1 }, { unique: true });
cardReminderSchema.index({ userId: 1 });
cardReminderSchema.index({ at: 1 });

export type CardReminder = InferSchemaType<typeof cardReminderSchema>;
export const CardReminderModel = model("CardReminder", cardReminderSchema);
