import { z } from "zod";
import { AUDIT_ACTION_KEYS, objectId } from "@ember/contracts";
import { can } from "../../core/rbac/can.js";
import { router } from "../../core/trpc/init.js";
import { assertCan, protectedProcedure } from "../../core/trpc/procedures.js";
import { assertBoardRole } from "../boards/boards.access.js";
import "./activity.permissions.js";
import { listActivity, listBoardActivity } from "./activity.service.js";

const listInput = z.object({
  userId: z.string().min(1).optional(),
  // Only what happened on this board, for everyone who can open it
  boardId: objectId.optional(),
  actions: z.array(z.enum(AUDIT_ACTION_KEYS)).max(AUDIT_ACTION_KEYS.length).optional(),
  search: z.string().trim().max(100).optional(),
  sinceDays: z.number().int().min(1).max(3650).optional(),
  cursor: objectId.nullish(),
  limit: z.number().int().min(1).max(100).default(30),
});

function toFilter({ sinceDays, cursor, search, ...filter }: z.infer<typeof listInput>) {
  return {
    ...filter,
    search: search || undefined,
    since: sinceDays ? new Date(Date.now() - sinceDays * 24 * 60 * 60 * 1000) : undefined,
    cursor: cursor ?? undefined,
  };
}

export const activityRouter = router({
  list: protectedProcedure.input(listInput).query(async ({ ctx, input }) => {
    if (input.boardId) {
      await assertBoardRole(ctx.session.user.id, input.boardId, "observer");
      return listBoardActivity(input.boardId, toFilter(input));
    }
    await assertCan(ctx.session.user, "activity.view");
    return listActivity({ ...toFilter(input), viewerId: ctx.session.user.id, includeEmails: await can(ctx.session.user, "users.view") });
  }),

  mine: protectedProcedure.input(listInput).query(async ({ ctx, input }) => {
    return listActivity({
      ...toFilter(input),
      userId: ctx.session.user.id,
      viewerId: ctx.session.user.id,
      includeEmails: await can(ctx.session.user, "users.view"),
    });
  }),
});
