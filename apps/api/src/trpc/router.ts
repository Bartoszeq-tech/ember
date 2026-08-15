import { publicProcedure, router } from "./trpc.js";
import { organizationsRouter } from "./routers/organizations.js";

export const appRouter = router({
  health: publicProcedure.query(() => ({
    ok: true,
    service: "anymatch-api",
  })),

  hello: publicProcedure.query(({ ctx }) => {
    const username = ctx.session?.user.username ?? "";
    return {
      message: `hello ${username}`.trim(),
    };
  }),

  organizations: organizationsRouter,
});

export type AppRouter = typeof appRouter;
