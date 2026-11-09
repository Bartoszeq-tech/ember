import { setGameEnabledInput } from "@anymatch/contracts";
import { router } from "../../core/trpc/init.js";
import { permissionProcedure } from "../../core/trpc/procedures.js";
import "./instance.permissions.js";
import { getInstanceOverview, listGameModules, setGameEnabled } from "./instance.service.js";

const manageProcedure = permissionProcedure("instance.settings.manage");

export const instanceRouter = router({
  overview: manageProcedure.query(() => getInstanceOverview()),

  gameModules: manageProcedure.query(() => listGameModules()),

  setGameEnabled: manageProcedure
    .input(setGameEnabledInput)
    .mutation(({ input }) => setGameEnabled(input.gameId, input.enabled)),
});
