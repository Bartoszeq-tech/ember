import { z } from "zod";
import { acceptInvitationInput, createInvitationInput, objectId } from "@ember/contracts";
import { router } from "../../core/trpc/init.js";
import { assertCan, permissionProcedure, publicProcedure } from "../../core/trpc/procedures.js";
import { assertBoardRole, listManagedBoards } from "../boards/boards.access.js";
import "./access.permissions.js";
import {
  acceptInvitation,
  createInvitation,
  createInvitationLink,
  listInvitations,
  previewInvitation,
  resendInvitation,
  revokeInvitation,
} from "./invitations.service.js";

const viewProcedure = permissionProcedure("users.view");
const manageProcedure = permissionProcedure("users.manage");
const byId = z.object({ id: objectId });

export const invitationsRouter = router({
  list: viewProcedure.query(() => listInvitations()),

  // Boards the signed-in user can add the people they invite to
  boardOptions: manageProcedure.query(({ ctx }) => listManagedBoards(ctx.session.user.id)),

  create: manageProcedure.input(createInvitationInput).mutation(async ({ ctx, input }) => {
    // Inviting with roles is granting them, so it needs the same permission as assigning one
    if (input.roleIds.length > 0) {
      await assertCan(ctx.session.user, "roles.manage");
    }
    // The same goes for boards: only their admins can add people
    await Promise.all(input.boards.map(({ boardId }) => assertBoardRole(ctx.session.user.id, boardId, "admin")));
    return createInvitation(input, ctx.session.user.id);
  }),

  resend: manageProcedure.input(byId).mutation(({ ctx, input }) => resendInvitation(input.id, ctx.session.user.id)),

  createLink: manageProcedure.input(byId).mutation(({ input }) => createInvitationLink(input.id)),

  revoke: manageProcedure.input(byId).mutation(({ input }) => revokeInvitation(input.id)),

  preview: publicProcedure.input(z.object({ token: z.string().min(1) })).query(({ input }) => previewInvitation(input.token)),

  accept: publicProcedure.input(acceptInvitationInput).mutation(({ input }) => acceptInvitation(input)),
});
