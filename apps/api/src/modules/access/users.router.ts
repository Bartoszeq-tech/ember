import { z } from "zod";
import { router } from "../../core/trpc/init.js";
import { permissionProcedure } from "../../core/trpc/procedures.js";
import "./access.permissions.js";
import { getUser, listUsers } from "./users.service.js";

const viewProcedure = permissionProcedure("users.view");

export const usersRouter = router({
  list: viewProcedure.query(() => listUsers()),

  byId: viewProcedure.input(z.object({ id: z.string().min(1) })).query(({ input }) => getUser(input.id)),
});
