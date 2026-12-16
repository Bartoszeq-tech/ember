import { router } from "../../core/trpc/init.js";
import { permissionProcedure } from "../../core/trpc/procedures.js";
import "./instance.permissions.js";
import { getInstanceOverview } from "./instance.service.js";

const manageProcedure = permissionProcedure("instance.settings.manage");

export const instanceRouter = router({
  overview: manageProcedure.query(() => getInstanceOverview()),
});
