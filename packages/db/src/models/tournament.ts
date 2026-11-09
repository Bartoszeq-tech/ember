import { Schema, model, type InferSchemaType } from "mongoose";

const tournamentSchema = new Schema(
  {
    name: { type: String, required: true },
    game: { type: String, required: true },
    logo: { type: Schema.Types.ObjectId, ref: "Asset", default: null },
    banner: { type: Schema.Types.ObjectId, ref: "Asset", default: null },
    color: { type: String, default: null },
  },
  { timestamps: true },
);

tournamentSchema.index({ createdAt: -1 });

export type Tournament = InferSchemaType<typeof tournamentSchema>;
export const TournamentModel = model("Tournament", tournamentSchema);
