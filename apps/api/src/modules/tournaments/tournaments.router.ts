import { z } from "zod";
import { createTournamentInput, objectId, updateTournamentInput } from "@anymatch/contracts";
import { router } from "../../core/trpc/init.js";
import { assertCan, permissionProcedure, protectedProcedure, publicProcedure } from "../../core/trpc/procedures.js";
import { gameId } from "../games/games.validators.js";
import "./tournaments.permissions.js";
import "./tournaments.uploads.js";
import {
  createTournament,
  deleteTournament,
  getTournament,
  listTournaments,
  searchTournaments,
  updateTournament,
} from "./tournaments.service.js";

export const tournamentsRouter = router({
  list: publicProcedure.query(() => listTournaments()),

  search: publicProcedure
    .input(z.object({ query: z.string().trim().max(100).optional(), limit: z.number().int().min(1).max(50).default(20) }))
    .query(({ input }) => searchTournaments(input)),

  byId: protectedProcedure.input(z.object({ id: objectId })).query(({ input }) => getTournament(input.id)),

  create: permissionProcedure("tournaments.create")
    .input(createTournamentInput.extend({ game: gameId }))
    .mutation(({ input }) => createTournament(input)),

  update: protectedProcedure
    .input(updateTournamentInput.extend({ id: objectId }))
    .mutation(async ({ ctx, input: { id, ...fields } }) => {
      await assertCan(ctx.session.user, "tournaments.update", id);
      return updateTournament(id, fields, ctx.session.user.id);
    }),

  delete: protectedProcedure
    .input(z.object({ id: objectId }))
    .mutation(async ({ ctx, input }) => {
      await assertCan(ctx.session.user, "tournaments.delete", input.id);
      await deleteTournament(input.id);
    }),
});
