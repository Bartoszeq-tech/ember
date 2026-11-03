import { ForbiddenError, UnauthorizedError } from "../errors.js";
import { can } from "../rbac/can.js";
import { auditScope } from "./audit.js";
import { domainErrors } from "./errors.js";
import { t } from "./init.js";

export const publicProcedure = t.procedure.use(domainErrors).use(auditScope);

export const protectedProcedure = publicProcedure.use(({ ctx, next }) => {
  if (!ctx.session) {
    throw new UnauthorizedError();
  }

  return next({ ctx: { session: ctx.session } });
});

export async function assertCan(user: { id: string }, permission: string, tournamentId?: string) {
  if (!(await can(user, permission, tournamentId))) {
    throw new ForbiddenError(`Missing permission: ${permission}`);
  }
}

export function permissionProcedure(permission: string) {
  return protectedProcedure.use(async ({ ctx, next }) => {
    await assertCan(ctx.session.user, permission);
    return next();
  });
}
