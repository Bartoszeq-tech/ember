import { z } from "zod";

export const ROLE_COLORS = [
  "slate",
  "red",
  "orange",
  "amber",
  "lime",
  "emerald",
  "teal",
  "sky",
  "blue",
  "indigo",
  "violet",
  "pink",
] as const;

export type RoleColor = (typeof ROLE_COLORS)[number];

export const DEFAULT_ROLE_COLOR: RoleColor = "slate";

export const ALL_PERMISSIONS = "*";

// Permission keys are checked against the registry on the API, which the client doesn't have
export const roleInput = z.object({
  name: z.string().trim().min(1, "Name is required").max(50, "Keep the name under 50 characters"),
  description: z.string().trim().max(200, "Keep the description under 200 characters"),
  color: z.enum(ROLE_COLORS),
  permissions: z.array(z.string()),
});

export type RoleInput = z.infer<typeof roleInput>;
