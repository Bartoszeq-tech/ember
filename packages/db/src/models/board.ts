import { BOARD_COLORS, DEFAULT_BOARD_COLOR } from "@ember/contracts";
import { Schema, model, type InferSchemaType } from "mongoose";

const boardSchema = new Schema(
  {
    name: { type: String, required: true },
    color: { type: String, enum: BOARD_COLORS, default: DEFAULT_BOARD_COLOR },
    // Optional cover image; the color still shows while it loads and when it's removed
    banner: { type: Schema.Types.ObjectId, ref: "Asset", default: null },
    // Board-wide settings of card features (its labels, custom field definitions, …), keyed by feature;
    // shapes live in @ember/contracts' CARD_FEATURES
    featureSettings: { type: Schema.Types.Mixed, default: () => ({}) },
    createdBy: { type: String, required: true },
  },
  { timestamps: true },
);

export type Board = InferSchemaType<typeof boardSchema>;
export const BoardModel = model("Board", boardSchema);
