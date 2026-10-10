import { TRPCError } from "@trpc/server";
import { can } from "../rbac/can.js";
import { t } from "./init.js";

export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }

  return next({ ctx: { session: ctx.session } });
});

export async function assertCan(user: { id: string }, permission: string, tournamentId?: string) {
  if (!(await can(user, permission, tournamentId))) {
    throw new TRPCError({ code: "FORBIDDEN", message: `Missing permission: ${permission}` });
  }
}

export function permissionProcedure(permission: string) {
  return protectedProcedure.use(async ({ ctx, next }) => {
    await assertCan(ctx.session.user, permission);
    return next();
  });
}
