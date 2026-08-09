import { z } from "zod";
import { OrganizationModel } from "@anymatch/db";
import { publicProcedure, router } from "./trpc.js";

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

  organizations: router({
    list: publicProcedure.query(async () => {
      const orgs = await OrganizationModel.find().sort({ createdAt: -1 }).lean();
      return orgs.map((org) => ({
        id: String(org._id),
        name: org.name,
        slug: org.slug,
      }));
    }),

    create: publicProcedure
      .input(
        z.object({
          name: z.string().min(1),
          slug: z
            .string()
            .min(1)
            .regex(/^[a-z0-9-]+$/, "slug must be lowercase alphanumeric with hyphens"),
        }),
      )
      .mutation(async ({ input }) => {
        const org = await OrganizationModel.create(input);
        return {
          id: String(org._id),
          name: org.name,
          slug: org.slug,
        };
      }),
  }),
});

export type AppRouter = typeof appRouter;
