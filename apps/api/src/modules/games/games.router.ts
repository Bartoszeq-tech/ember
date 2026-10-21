import { router } from "../../core/trpc/init.js";
import { protectedProcedure } from "../../core/trpc/procedures.js";
import { listGameModules } from "./games.registry.js";

export const gamesRouter = router({
  list: protectedProcedure.query(() => listGameModules()),
});
