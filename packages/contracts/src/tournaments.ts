import { z } from "zod";

const tournamentName = z.string().trim().min(1, "Name is required");

export const createTournamentInput = z.object({
  name: tournamentName,
  game: z.string().min(1, "Pick a game"),
});

export const updateTournamentInput = z.object({
  name: tournamentName,
});

export type CreateTournamentInput = z.infer<typeof createTournamentInput>;
export type UpdateTournamentInput = z.infer<typeof updateTournamentInput>;
