import { z } from "zod";
import { objectId } from "./common.js";
import { displayName, email, username } from "./invitations.js";

export const updateUserProfileInput = z.object({
  name: displayName,
  username,
});

export const updateUserEmailInput = z.object({
  email,
});

// "initials" shows no picture, "gravatar" uses the picture linked to the user's email on gravatar.com,
// "upload" uses the picture the user uploaded
export const AVATAR_SOURCES = ["initials", "gravatar", "upload"] as const;
export type AvatarSource = (typeof AVATAR_SOURCES)[number];

export const updateAvatarInput = z.object({
  source: z.enum(AVATAR_SOURCES),
  // A freshly uploaded "user.avatar" asset to use; null removes the uploaded picture, left out keeps it
  upload: objectId.nullable().optional(),
});

export const suspendUserInput = z.object({
  reason: z.string().trim().max(500, "Keep it under 500 characters"),
});

export type SuspendUserInput = z.infer<typeof suspendUserInput>;
export type UpdateUserProfileInput = z.infer<typeof updateUserProfileInput>;
export type UpdateAvatarInput = z.infer<typeof updateAvatarInput>;
export type UpdateUserEmailInput = z.infer<typeof updateUserEmailInput>;
