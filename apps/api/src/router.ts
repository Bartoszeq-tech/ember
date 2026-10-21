import { router } from "./core/trpc/init.js";
import { rolesRouter } from "./modules/access/roles.router.js";
import { usersRouter } from "./modules/access/users.router.js";
import { gamesRouter } from "./modules/games/games.router.js";
import { meRouter } from "./modules/me/me.router.js";
import { tournamentsRouter } from "./modules/tournaments/tournaments.router.js";
import "./modules/placeholder.permissions.js";

export const appRouter = router({
  games: gamesRouter,
  me: meRouter,
  roles: rolesRouter,
  tournaments: tournamentsRouter,
  users: usersRouter,
});

export type AppRouter = typeof appRouter;
