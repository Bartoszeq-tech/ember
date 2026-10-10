import { z } from "zod";

const nameSchema = z.string().trim().min(1, "Name is required");

// Mirrors the API's slug rule
const slugSchema = z
  .string()
  .min(1, "Slug is required")
  .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and hyphens only");

export const createTournamentSchema = z.object({
  name: nameSchema,
  slug: slugSchema,
});

export const updateTournamentSchema = z.object({
  name: nameSchema,
});

export type CreateTournamentValues = z.infer<typeof createTournamentSchema>;
export type UpdateTournamentValues = z.infer<typeof updateTournamentSchema>;

export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
