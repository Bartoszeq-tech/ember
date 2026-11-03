import { Schema, model, type InferSchemaType } from "mongoose";

const tournamentSchema = new Schema(
  {
    name: { type: String, required: true },
    game: { type: String, required: true },
  },
  { timestamps: true },
);

tournamentSchema.index({ createdAt: -1 });

export type Tournament = InferSchemaType<typeof tournamentSchema>;
export const TournamentModel = model("Tournament", tournamentSchema);
