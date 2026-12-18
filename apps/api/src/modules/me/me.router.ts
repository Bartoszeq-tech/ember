import { z } from "zod";
import { updateAvatarInput } from "@ember/contracts";
import { can, listGrantedPermissions } from "../../core/rbac/can.js";
import { permissionKey } from "../../core/rbac/validators.js";
import { router } from "../../core/trpc/init.js";
import { protectedProcedure } from "../../core/trpc/procedures.js";
import { getAvatar, updateAvatar } from "./avatar.service.js";
import "./me.uploads.js";

export const meRouter = router({
  can: protectedProcedure
    .input(z.object({ permission: permissionKey }))
    .query(({ ctx, input }) => can(ctx.session.user, input.permission)),

  permissions: protectedProcedure.query(({ ctx }) => listGrantedPermissions(ctx.session.user)),

  avatar: protectedProcedure.query(({ ctx }) => getAvatar(ctx.session.user.id)),

  updateAvatar: protectedProcedure
    .input(updateAvatarInput)
    .mutation(({ ctx, input }) => updateAvatar(ctx.session.user.id, input)),
});
