import { z } from "zod";
import { can } from "../../rbac/can.js";
import { router } from "../init.js";
import { protectedProcedure } from "../procedures.js";
import { objectId, permissionKey } from "../validators.js";

export const meRouter = router({
  can: protectedProcedure
    .input(z.object({ permission: permissionKey, tournamentId: objectId.optional() }))
    .query(({ ctx, input }) => can(ctx.session.user, input.permission, input.tournamentId)),
});
