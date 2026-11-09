import { z } from "zod";
import { hexColor, objectId } from "./common.js";

const tournamentName = z.string().trim().min(1, "Name is required");

export const createTournamentInput = z.object({
  name: tournamentName,
  game: z.string().min(1, "Pick a game"),
});

export const tournamentDetailsInput = z.object({
  name: tournamentName,
});

// Images take the id of an asset uploaded through POST /uploads, or null to remove them
export const updateTournamentInput = tournamentDetailsInput.partial().extend({
  logo: objectId.nullable().optional(),
  banner: objectId.nullable().optional(),
  // Banner backdrop color; null falls back to the game's colors
  color: hexColor.nullable().optional(),
});

export type CreateTournamentInput = z.infer<typeof createTournamentInput>;
export type TournamentDetailsInput = z.infer<typeof tournamentDetailsInput>;
export type UpdateTournamentInput = z.infer<typeof updateTournamentInput>;
