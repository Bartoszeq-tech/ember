import { router } from "./init.js";
import { publicProcedure } from "./procedures.js";
import { tournamentsRouter } from "./routers/tournaments.js";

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

  tournaments: tournamentsRouter,
});

export type AppRouter = typeof appRouter;
