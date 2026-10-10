import { TRPCError } from "@trpc/server";
import { t } from "./init.js";

export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }

  // Narrows ctx.session to non-null for downstream procedures
  return next({ ctx: { session: ctx.session } });
});
