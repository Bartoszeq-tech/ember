import { z } from "zod";
import { roleColorKeys, type RoleColor } from "./role-colors";

// Mirrors the API's role rules
export const roleSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(50, "Keep the name under 50 characters"),
  description: z.string().trim().max(200, "Keep the description under 200 characters"),
  color: z.enum(roleColorKeys as [RoleColor, ...RoleColor[]]),
  permissions: z.array(z.string()),
});

export type RoleValues = z.infer<typeof roleSchema>;
