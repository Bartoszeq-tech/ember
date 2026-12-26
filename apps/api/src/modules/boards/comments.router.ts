import { createCommentInput, objectId, updateCommentInput } from "@ember/contracts";
import { z } from "zod";
import { router } from "../../core/trpc/init.js";
import { protectedProcedure } from "../../core/trpc/procedures.js";
import { assertBoardRole } from "./boards.access.js";
import { createComment, deleteComment, editableCommentBoard, listComments, updateComment } from "./comments.service.js";
import { contentProcedure, onBoard } from "./content.router.js";
import { cardBoard, editableCardBoard } from "./content.service.js";

// Everyone who can open a card reads its comments; members and admins of the board write them
export const commentsRouter = router({
  list: protectedProcedure
    .input(z.object({ cardId: objectId, cursor: objectId.nullish(), limit: z.number().int().min(1).max(50).default(20) }))
    .query(async ({ ctx, input }) => {
      await assertBoardRole(ctx.session.user.id, await cardBoard(input.cardId), "observer");
      return listComments(input.cardId, { cursor: input.cursor ?? undefined, limit: input.limit });
    }),
  create: contentProcedure
    .input(createCommentInput)
    .mutation(({ ctx, input }) =>
      onBoard(ctx, editableCardBoard(input.cardId), (boardId) => createComment(input, boardId, ctx.session.user), input.cardId),
    ),
  update: contentProcedure
    .input(updateCommentInput)
    .mutation(({ ctx, input }) => onBoard(ctx, editableCommentBoard(input.id), () => updateComment(input.id, input.text, ctx.session.user))),
  delete: contentProcedure
    .input(z.object({ id: objectId }))
    .mutation(({ ctx, input }) =>
      onBoard(ctx, editableCommentBoard(input.id), (_boardId, role) => deleteComment(input.id, ctx.session.user.id, role)),
    ),
});
