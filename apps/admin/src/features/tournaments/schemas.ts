import { z } from "zod";

const nameSchema = z.string().trim().min(1, "Name is required");

export const createTournamentSchema = z.object({
  name: nameSchema,
});

export const updateTournamentSchema = z.object({
  name: nameSchema,
});

export type CreateTournamentValues = z.infer<typeof createTournamentSchema>;
export type UpdateTournamentValues = z.infer<typeof updateTournamentSchema>;
