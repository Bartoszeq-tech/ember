import { z } from "zod";
import { publicProcedure, router } from "./trpc.js";
import { organizationsRouter } from "./routers/organizations.js";

export const appRouter = router({
  health: publicProcedure.query(() => ({
    ok: true,
    service: "anymatch-api",
  })),

  hello: publicProcedure
    .input(z.object({ name: z.string().min(1) }).default({ name: "world" }))
    .query(({ input }) => ({
      message: `Hello, ${input.name}`,
    })),

  organizations: organizationsRouter,
});

export type AppRouter = typeof appRouter;
