import { z } from "zod";
import { objectId } from "@anymatch/contracts";
import { can, listGrantedPermissions } from "../../core/rbac/can.js";
import { permissionKey } from "../../core/rbac/validators.js";
import { router } from "../../core/trpc/init.js";
import { protectedProcedure } from "../../core/trpc/procedures.js";

export const meRouter = router({
  can: protectedProcedure
    .input(z.object({ permission: permissionKey, tournamentId: objectId.optional() }))
    .query(({ ctx, input }) => can(ctx.session.user, input.permission, input.tournamentId)),

  permissions: protectedProcedure.query(({ ctx }) => listGrantedPermissions(ctx.session.user)),
});
