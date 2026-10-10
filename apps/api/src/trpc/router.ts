import { router } from "./init.js";
import { meRouter } from "./routers/me.js";
import { rolesRouter } from "./routers/roles.js";
import { tournamentsRouter } from "./routers/tournaments.js";
import { usersRouter } from "./routers/users.js";

export const appRouter = router({
  me: meRouter,
  roles: rolesRouter,
  tournaments: tournamentsRouter,
  users: usersRouter,
});

export type AppRouter = typeof appRouter;
