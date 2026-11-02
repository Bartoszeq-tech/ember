import { z } from "zod";
import { displayName, email, username } from "./invitations.js";

export const updateUserProfileInput = z.object({
  name: displayName,
  username,
});

export const updateUserEmailInput = z.object({
  email,
});

export const suspendUserInput = z.object({
  reason: z.string().trim().max(500, "Keep it under 500 characters"),
});

export type SuspendUserInput = z.infer<typeof suspendUserInput>;
export type UpdateUserProfileInput = z.infer<typeof updateUserProfileInput>;
export type UpdateUserEmailInput = z.infer<typeof updateUserEmailInput>;
