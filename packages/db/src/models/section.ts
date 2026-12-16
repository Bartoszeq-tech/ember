import { Schema, model, type InferSchemaType } from "mongoose";

// A horizontal band on a board that groups lists. `position` orders sections top to bottom
const sectionSchema = new Schema(
  {
    board: { type: Schema.Types.ObjectId, ref: "Board", required: true },
    name: { type: String, required: true, trim: true },
    position: { type: Number, required: true },
  },
  { timestamps: true },
);

sectionSchema.index({ board: 1, position: 1 });

export type Section = InferSchemaType<typeof sectionSchema>;
export const SectionModel = model("Section", sectionSchema);
