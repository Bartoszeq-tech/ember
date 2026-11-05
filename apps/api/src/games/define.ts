import type { AnyRouter } from "@trpc/server";
import { objectId } from "@anymatch/contracts";
import { TournamentModel } from "@anymatch/db";
import type { GameId } from "@anymatch/games";
import { z } from "zod";
import { NotFoundError } from "../core/errors.js";
import type { PermissionGroupDefinition } from "../core/rbac/permissions.js";
import { protectedProcedure } from "../core/trpc/procedures.js";
import { toTournamentDto } from "../modules/tournaments/tournaments.mappers.js";

export type GameServer<TId extends GameId = GameId> = {
  id: TId;
  // Keys must start with `game.<id>.`
  permissions?: Omit<PermissionGroupDefinition, "key">;
  router?: AnyRouter;
};

// Keyed by game id; the key must match the module's own id
export type GameServerMap = { [K in GameId]?: GameServer<K> };

type RoutesOf<T> = {
  [K in keyof T as T[K] extends { router: AnyRouter } ? K : never]: T[K] extends { router: infer R } ? R : never;
};

export function routesOf<const T extends GameServerMap>(servers: T): RoutesOf<T> {
  return Object.fromEntries(
    Object.entries(servers).flatMap(([id, server]) => (server?.router ? [[id, server.router]] : [])),
  ) as RoutesOf<T>;
}

export function defineGameServer<const T extends GameServer>(server: T): T {
  return server;
}

// Takes `tournamentId` and only runs for tournaments played in this game, so game routes can't be called on other tournaments
export function gameProcedure(gameId: GameId) {
  return protectedProcedure
    .input(z.object({ tournamentId: objectId }))
    .use(async ({ input, next }) => {
      const tournament = await TournamentModel.findById(input.tournamentId).lean();
      if (!tournament || tournament.game !== gameId) {
        throw new NotFoundError("Tournament");
      }
      return next({ ctx: { tournament: toTournamentDto(tournament) } });
    });
}
