import { router } from "./core/trpc/init.js";
import { boardsRouter } from "./modules/boards/boards.router.js";
import { commentsRouter } from "./modules/boards/comments.router.js";
import { cardsRouter, listsRouter, sectionsRouter } from "./modules/boards/content.router.js";
import { activityRouter } from "./modules/activity/activity.router.js";
import { invitationsRouter } from "./modules/access/invitations.router.js";
import { rolesRouter } from "./modules/access/roles.router.js";
import { usersRouter } from "./modules/access/users.router.js";
import { instanceRouter } from "./modules/instance/instance.router.js";
import { meRouter } from "./modules/me/me.router.js";
import { remindersRouter } from "./modules/reminders/reminders.router.js";
import { systemRouter } from "./modules/system/system.router.js";

export const appRouter = router({
  // Me
  me: meRouter,
  // Boards
  boards: boardsRouter,
  sections: sectionsRouter,
  lists: listsRouter,
  cards: cardsRouter,
  comments: commentsRouter,
  reminders: remindersRouter,
  // Access
  invitations: invitationsRouter,
  users: usersRouter,
  roles: rolesRouter,
  activity: activityRouter,
  // System
  instance: instanceRouter,
  system: systemRouter,
});

export type AppRouter = typeof appRouter;
