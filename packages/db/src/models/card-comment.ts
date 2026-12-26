import { Schema, model, type InferSchemaType } from "mongoose";

const cardCommentSchema = new Schema(
  {
    board: { type: Schema.Types.ObjectId, ref: "Board", required: true },
    card: { type: Schema.Types.ObjectId, ref: "Card", required: true },
    // Null for comments that came with an imported board: the file can't prove who wrote them, so they only
    // carry a name
    author: { type: String, default: null },
    importedAuthor: { type: String, default: null },
    text: { type: String, required: true },
    editedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

cardCommentSchema.index({ card: 1, _id: -1 });
// Comment counts on the cards of a board
cardCommentSchema.index({ board: 1, card: 1 });

export type CardComment = InferSchemaType<typeof cardCommentSchema>;
export const CardCommentModel = model("CardComment", cardCommentSchema);
