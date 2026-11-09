import { router } from "./core/trpc/init.js";
import { gameRoutes } from "./games/index.js";
import { activityRouter } from "./modules/activity/activity.router.js";
import { invitationsRouter } from "./modules/access/invitations.router.js";
import { rolesRouter } from "./modules/access/roles.router.js";
import { usersRouter } from "./modules/access/users.router.js";
import { gamesRouter } from "./modules/games/games.router.js";
import { instanceRouter } from "./modules/instance/instance.router.js";
import { meRouter } from "./modules/me/me.router.js";
import { systemRouter } from "./modules/system/system.router.js";
import { tournamentsRouter } from "./modules/tournaments/tournaments.router.js";

export const appRouter = router({
  // Me
  me: meRouter,
  // Access
  invitations: invitationsRouter,
  users: usersRouter,
  roles: rolesRouter,
  activity: activityRouter,
  // Tournaments
  tournaments: tournamentsRouter,
  games: gamesRouter,
  game: gameRoutes,
  // System
  instance: instanceRouter,
  system: systemRouter,
});

export type AppRouter = typeof appRouter;
