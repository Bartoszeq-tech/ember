import { Schema, model, type InferSchemaType } from "mongoose";

const tournamentSchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
  },
  { timestamps: true },
);

export type Tournament = InferSchemaType<typeof tournamentSchema>;
export const TournamentModel = model("Tournament", tournamentSchema);
