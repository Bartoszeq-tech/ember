import { z } from "zod";
import { createTournamentInput, updateTournamentInput } from "@anymatch/contracts";
import { RoleAssignmentModel, TournamentModel } from "@anymatch/db";
import { TRPCError } from "@trpc/server";
import { router } from "../init.js";
import { assertCan, permissionProcedure, protectedProcedure, publicProcedure } from "../procedures.js";
import { gameId, objectId } from "../validators.js";

function toTournamentDto(tournament: { _id: unknown; name: string; game?: string | null }) {
  return {
    id: String(tournament._id),
    name: tournament.name,
    // Tournaments created before games existed have none
    game: tournament.game ?? null,
  };
}

export const tournamentsRouter = router({
  list: publicProcedure.query(async () => {
    const tournaments = await TournamentModel.find().sort({ createdAt: -1 }).lean();
    return tournaments.map(toTournamentDto);
  }),

  byId: protectedProcedure.input(z.object({ id: objectId })).query(async ({ input }) => {
    const tournament = await TournamentModel.findById(input.id).lean();
    if (!tournament) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Tournament not found" });
    }
    return toTournamentDto(tournament);
  }),

  create: permissionProcedure("tournaments.create")
    .input(createTournamentInput.extend({ game: gameId }))
    .mutation(async ({ input }) => {
      const tournament = await TournamentModel.create(input);
      return toTournamentDto(tournament);
    }),

  update: protectedProcedure
    .input(updateTournamentInput.extend({ id: objectId }))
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
