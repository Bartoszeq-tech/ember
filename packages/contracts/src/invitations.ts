import { locales } from "@anymatch/i18n";
import { z } from "zod";
import { objectId } from "./common.js";

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export const username = z
  .string()
  .trim()
  .min(USERNAME_MIN_LENGTH, `Use at least ${USERNAME_MIN_LENGTH} characters`)
  .max(USERNAME_MAX_LENGTH, `Use at most ${USERNAME_MAX_LENGTH} characters`)
  .regex(/^[a-zA-Z0-9_.]+$/, "Use only letters, numbers, underscores and dots");

export const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(PASSWORD_MAX_LENGTH, `Use at most ${PASSWORD_MAX_LENGTH} characters`);

export const email = z.string().trim().toLowerCase().email("Enter a valid email address");

export const displayName = z.string().trim().min(1, "Enter a display name").max(50, "Keep it under 50 characters");

export const invitationRoleInput = z.object({
  roleId: objectId,
  tournamentId: objectId.nullable(),
});

export const createInvitationInput = z.object({
  email,
  username,
  name: displayName,
  locale: z.enum(locales),
  roles: z.array(invitationRoleInput).max(50),
  sendEmail: z.boolean(),
});

export const acceptInvitationInput = z.object({
  token: z.string().min(1),
  name: displayName,
  password: newPassword,
});

export type InvitationRoleInput = z.infer<typeof invitationRoleInput>;
export type CreateInvitationInput = z.infer<typeof createInvitationInput>;
export type AcceptInvitationInput = z.infer<typeof acceptInvitationInput>;
