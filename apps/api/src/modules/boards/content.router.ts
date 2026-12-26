import {
  type BoardRole,
  createCardInput,
  createListInput,
  createSectionInput,
  moveCardInput,
  moveListInput,
  moveSectionInput,
  objectId,
  renameListInput,
  renameSectionInput,
  setCardDoneInput,
  setCardFeatureInput,
  updateCardInput,
} from "@ember/contracts";
import { z } from "zod";
import type { Context } from "../../core/trpc/context.js";
import { router } from "../../core/trpc/init.js";
import { protectedProcedure } from "../../core/trpc/procedures.js";
import { listCardActivity } from "../activity/activity.service.js";
import { assertBoardRole } from "./boards.access.js";
import { notifyBoard } from "./boards.events.js";
import {
  archiveCard,
  cardBoard,
  createCard,
  createList,
  createSection,
  deleteCard,
  deleteList,
  deleteSection,
  editableCardBoard,
  getCard,
  listBoard,
  moveCard,
  moveList,
  moveSection,
  renameList,
  renameSection,
  restoreCard,
  sectionBoard,
  setCardDone,
  setCardFeature,
  updateCard,
} from "./content.service.js";

const byId = z.object({ id: objectId });

/**
 * Board content changes all the time, so only what matters later is written to the activity log; content.audit.ts
 * decides. That's why mutations here aren't required to record an event.
 * Observers can only look; members and admins can change everything on the board.
 */
export const contentProcedure = protectedProcedure.meta({ audit: false });

type Ctx = Pick<Context, "clientId"> & { session: NonNullable<Context["session"]> };

// Checks the user may edit the board, runs the change, then tells the board's viewers
export async function onBoard<T>(
  ctx: Ctx,
  boardId: string | Promise<string>,
  change: (boardId: string, role: BoardRole) => Promise<T>,
  // The card that changes, for changes to a single one
  cardId?: string,
) {
  const id = await boardId;
  const { role } = await assertBoardRole(ctx.session.user.id, id, "member");
  const result = await change(id, role!);
  notifyBoard(ctx, id, "content", cardId);
  return result;
}

export const sectionsRouter = router({
  create: contentProcedure
    .input(createSectionInput)
    .mutation(({ ctx, input }) => onBoard(ctx, input.boardId, () => createSection(input))),
  rename: contentProcedure
    .input(renameSectionInput)
    .mutation(({ ctx, input }) => onBoard(ctx, sectionBoard(input.id), () => renameSection(input.id, input.name))),
  move: contentProcedure
    .input(moveSectionInput)
    .mutation(({ ctx, input }) => onBoard(ctx, sectionBoard(input.id), (boardId) => moveSection(input.id, boardId, input))),
  delete: contentProcedure
    .input(byId)
    .mutation(({ ctx, input }) => onBoard(ctx, sectionBoard(input.id), () => deleteSection(input.id))),
});

export const listsRouter = router({
  create: contentProcedure
    .input(createListInput)
    .mutation(({ ctx, input }) => onBoard(ctx, sectionBoard(input.sectionId), (boardId) => createList(input, boardId))),
  rename: contentProcedure
    .input(renameListInput)
    .mutation(({ ctx, input }) => onBoard(ctx, listBoard(input.id), () => renameList(input.id, input.name))),
  move: contentProcedure
    .input(moveListInput)
    .mutation(({ ctx, input }) =>
      onBoard(ctx, listBoard(input.id), (boardId) => moveList(input.id, boardId, input.sectionId, input)),
    ),
  delete: contentProcedure
    .input(byId)
    .mutation(({ ctx, input }) => onBoard(ctx, listBoard(input.id), () => deleteList(input.id))),
});

export const cardsRouter = router({
  byId: protectedProcedure.input(byId).query(async ({ ctx, input }) => {
    await assertBoardRole(ctx.session.user.id, await cardBoard(input.id), "observer");
    return getCard(input.id);
  }),
  // The card's history, for everyone who can open it
  activity: protectedProcedure
    .input(byId.extend({ cursor: objectId.nullish(), limit: z.number().int().min(1).max(50).default(10) }))
    .query(async ({ ctx, input }) => {
      await assertBoardRole(ctx.session.user.id, await cardBoard(input.id), "observer");
      return listCardActivity(input.id, { cursor: input.cursor ?? undefined, limit: input.limit });
    }),
  // One procedure for every card feature; see CARD_FEATURES in @ember/contracts
  setFeature: contentProcedure
    .input(setCardFeatureInput)
    .mutation(({ ctx, input }) =>
      onBoard(ctx, editableCardBoard(input.id), () => setCardFeature(input.id, input.feature, input.value, input.base), input.id),
    ),
  create: contentProcedure
    .input(createCardInput)
    .mutation(({ ctx, input }) =>
      onBoard(ctx, listBoard(input.listId), (boardId) => createCard(input, boardId, ctx.session.user.id)),
    ),
  update: contentProcedure
    .input(updateCardInput)
    .mutation(({ ctx, input }) => onBoard(ctx, editableCardBoard(input.id), () => updateCard(input.id, input.title, input.base), input.id)),
  setDone: contentProcedure
    .input(setCardDoneInput)
    .mutation(({ ctx, input }) => onBoard(ctx, editableCardBoard(input.id), () => setCardDone(input.id, input.done), input.id)),
  move: contentProcedure
    .input(moveCardInput)
    .mutation(({ ctx, input }) =>
      onBoard(ctx, editableCardBoard(input.id), (boardId) => moveCard(input.id, boardId, input.listId, input), input.id),
    ),
  archive: contentProcedure
    .input(byId)
    .mutation(({ ctx, input }) => onBoard(ctx, cardBoard(input.id), () => archiveCard(input.id))),
  restore: contentProcedure
    .input(byId)
    .mutation(({ ctx, input }) => onBoard(ctx, cardBoard(input.id), (boardId) => restoreCard(input.id, boardId), input.id)),
  delete: contentProcedure
    .input(byId)
    .mutation(({ ctx, input }) => onBoard(ctx, cardBoard(input.id), () => deleteCard(input.id))),
});
