import { z } from "zod";
import { RoleAssignmentModel, TournamentModel } from "@anymatch/db";
import { TRPCError } from "@trpc/server";
import { router } from "../init.js";
import { assertCan, permissionProcedure, protectedProcedure, publicProcedure } from "../procedures.js";
import { objectId } from "../validators.js";

function toTournamentDto(tournament: { _id: unknown; name: string; slug: string }) {
  return {
    id: String(tournament._id),
    name: tournament.name,
    slug: tournament.slug,
  };
}

export const tournamentsRouter = router({
  list: publicProcedure.query(async () => {
    const tournaments = await TournamentModel.find().sort({ createdAt: -1 }).lean();
    return tournaments.map(toTournamentDto);
  }),

  bySlug: protectedProcedure
    .input(z.object({ slug: z.string().min(1) }))
    .query(async ({ input }) => {
      const tournament = await TournamentModel.findOne({ slug: input.slug }).lean();
      if (!tournament) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Tournament not found" });
      }
      return toTournamentDto(tournament);
    }),

  create: permissionProcedure("tournaments.create")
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
      return toTournamentDto(tournament);
    }),

  update: protectedProcedure
    .input(z.object({ id: objectId, name: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      await assertCan(ctx.session.user, "tournaments.update", input.id);

      const tournament = await TournamentModel.findByIdAndUpdate(
        input.id,
        { name: input.name },
        { new: true },
      ).lean();
      if (!tournament) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }
      return toTournamentDto(tournament);
    }),

  delete: protectedProcedure
    .input(z.object({ id: objectId }))
    .mutation(async ({ ctx, input }) => {
      await assertCan(ctx.session.user, "tournaments.delete", input.id);

      await TournamentModel.deleteOne({ _id: input.id });
      await RoleAssignmentModel.deleteMany({ tournament: input.id });
    }),
});
