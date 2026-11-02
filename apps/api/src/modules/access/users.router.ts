import { z } from "zod";
import { suspendUserInput, updateUserEmailInput, updateUserProfileInput } from "@anymatch/contracts";
import { router } from "../../core/trpc/init.js";
import { permissionProcedure } from "../../core/trpc/procedures.js";
import "./access.permissions.js";
import {
  deleteUser,
  disableUserTwoFactor,
  getUser,
  listUsers,
  revokeUserSessions,
  sendUserPasswordReset,
  suspendUser,
  unsuspendUser,
  updateUserEmail,
  updateUserProfile,
} from "./users.service.js";

const viewProcedure = permissionProcedure("users.view");
const manageProcedure = permissionProcedure("users.manage");
const byId = z.object({ id: z.string().min(1) });

export const usersRouter = router({
  list: viewProcedure.query(() => listUsers()),

  byId: viewProcedure.input(byId).query(({ input }) => getUser(input.id)),

  updateProfile: manageProcedure
    .input(updateUserProfileInput.extend(byId.shape))
    .mutation(({ input: { id, ...fields } }) => updateUserProfile(id, fields)),

  updateEmail: manageProcedure
    .input(updateUserEmailInput.extend(byId.shape))
    .mutation(({ input: { id, ...fields } }) => updateUserEmail(id, fields)),

  sendPasswordReset: manageProcedure.input(byId).mutation(({ input }) => sendUserPasswordReset(input.id)),

  disableTwoFactor: manageProcedure.input(byId).mutation(({ input }) => disableUserTwoFactor(input.id)),

  revokeSessions: manageProcedure.input(byId).mutation(({ input }) => revokeUserSessions(input.id)),

  suspend: manageProcedure
    .input(suspendUserInput.extend(byId.shape))
    .mutation(({ ctx, input: { id, ...fields } }) => suspendUser(id, fields, ctx.session.user.id)),

  unsuspend: manageProcedure.input(byId).mutation(({ input }) => unsuspendUser(input.id)),

  delete: manageProcedure.input(byId).mutation(({ ctx, input }) => deleteUser(input.id, ctx.session.user.id)),
});
