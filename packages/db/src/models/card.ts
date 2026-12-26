import { Schema, model, type InferSchemaType } from "mongoose";

const cardSchema = new Schema(
  {
    board: { type: Schema.Types.ObjectId, ref: "Board", required: true },
    list: { type: Schema.Types.ObjectId, ref: "List", required: true },
    title: { type: String, required: true, trim: true },
    position: { type: Number, required: true },
    // Finished or not; one status for the whole card, read by every feature
    done: { type: Boolean, default: false },
    // When it was archived; null while it's on the board. Archived cards keep their list and position to return to
    archivedAt: { type: Date, default: null },
    createdBy: { type: String, default: null },
    // Card feature data keyed by feature (description, dueDate, …); shapes and validation live in
    // @ember/contracts' CARD_FEATURES, so adding a feature needs no change here
    features: { type: Schema.Types.Mixed, default: () => ({}) },
  },
  { timestamps: true },
);

cardSchema.index({ board: 1, archivedAt: -1 });
cardSchema.index({ list: 1, position: 1 });
// "Assigned to you" on the overview: open cards that list a user among their assignees
cardSchema.index({ "features.assignees": 1, done: 1 });

// Reminders: open cards due around now
cardSchema.index({ "features.dueDate.date": 1 }, { sparse: true });

export type Card = InferSchemaType<typeof cardSchema>;
export const CardModel = model("Card", cardSchema);
