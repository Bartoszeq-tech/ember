import { z } from "zod";
import { NotFoundError } from "../../core/errors.js";
import { router } from "../../core/trpc/init.js";
import { protectedProcedure } from "../../core/trpc/procedures.js";
import { getGame, listGames } from "./games.registry.js";

export const gamesRouter = router({
  list: protectedProcedure.query(() => listGames()),

  byId: protectedProcedure.input(z.object({ id: z.string() })).query(({ input }) => {
    const game = getGame(input.id);
    if (!game) {
      throw new NotFoundError("Game");
    }
    return game;
  }),
});
