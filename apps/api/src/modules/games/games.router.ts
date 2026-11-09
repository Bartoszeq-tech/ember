import { z } from "zod";
import { NotFoundError } from "../../core/errors.js";
import { router } from "../../core/trpc/init.js";
import { protectedProcedure } from "../../core/trpc/procedures.js";
import { getInstanceSettings } from "../instance/instance.service.js";
import { getGame, listGames } from "./games.registry.js";

export const gamesRouter = router({
  // Every known game, disabled ones included, so existing tournaments can still show theirs
  list: protectedProcedure.query(async () => {
    const { disabledGames } = await getInstanceSettings();
    return listGames().map((game) => ({ ...game, enabled: !disabledGames.includes(game.id) }));
  }),

  byId: protectedProcedure.input(z.object({ id: z.string() })).query(({ input }) => {
    const game = getGame(input.id);
    if (!game) {
      throw new NotFoundError("Game");
    }
    return game;
  }),
});
