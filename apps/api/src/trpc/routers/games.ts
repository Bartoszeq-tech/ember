import { listGameModules } from "../../games/registry.js";
import { router } from "../init.js";
import { protectedProcedure } from "../procedures.js";

export const gamesRouter = router({
  list: protectedProcedure.query(() => listGameModules()),
});
