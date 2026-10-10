import { z } from "zod";
import { TournamentModel } from "@anymatch/db";
import { router } from "../init.js";
import { protectedProcedure, publicProcedure } from "../procedures.js";

export const tournamentsRouter = router({
  list: publicProcedure.query(async () => {
    const tournaments = await TournamentModel.find().sort({ createdAt: -1 }).lean();
    return tournaments.map((tournament) => ({
      id: String(tournament._id),
      name: tournament.name,
      slug: tournament.slug,
    }));
  }),

  create: protectedProcedure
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
      const tournament = await TournamentModel.create(input);
      return {
        id: String(tournament._id),
        name: tournament.name,
        slug: tournament.slug,
      };
    }),
});
