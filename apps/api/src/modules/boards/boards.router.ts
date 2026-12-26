import { z } from "zod";
import {
  addBoardMemberInput,
  boardEventsInput,
  boardPresenceInput,
  createBoardInput,
  objectId,
  setBoardFeatureSettingsInput,
  updateBoardInput,
  updateBoardMemberInput,
} from "@ember/contracts";
import { router } from "../../core/trpc/init.js";
import { permissionProcedure, protectedProcedure } from "../../core/trpc/procedures.js";
import type { BoardEvent } from "@ember/contracts";
import { TRPCError } from "@trpc/server";
import { shutdownSignal } from "../../core/lifecycle.js";
import { listen } from "../../core/realtime/index.js";
import { assertBoardRole, getBoardAccess, hasBoardRole } from "./boards.access.js";
import { announceLeft, announcePresence, boardChannel, notifyBoard } from "./boards.events.js";
import { getBoardContent, listArchivedCards, listAssignedCards } from "./content.service.js";
import "./boards.permissions.js";
import "./boards.uploads.js";
import "./card-images.js";
import {
  addBoardMember,
  createBoard,
  deleteBoard,
  getBoard,
  listBoards,
  listMemberCandidates,
  listOtherBoards,
  removeBoardMember,
  setBoardFavorite,
  setBoardFeatureSettings,
  updateBoard,
  updateBoardMemberRole,
} from "./boards.service.js";

const byId = z.object({ id: objectId });

export const boardsRouter = router({
  list: protectedProcedure.query(({ ctx }) => listBoards(ctx.session.user.id)),

  // Boards the user isn't a member of but can open anyway. Kept apart from their own, which the overview shows too
  others: permissionProcedure("boards.manage").query(({ ctx }) => listOtherBoards(ctx.session.user.id)),

  // Open cards assigned to the signed-in user across their boards, for the overview
  assignedToMe: protectedProcedure.query(({ ctx }) => listAssignedCards(ctx.session.user.id)),

  byId: protectedProcedure.input(byId).query(async ({ ctx, input }) => {
    const access = await assertBoardRole(ctx.session.user.id, input.id, "observer");
    return getBoard(access.board, { role: access.role!, member: access.member, favorite: access.favorite });
  }),

  // A personal preference: it isn't audited, and other people viewing the board aren't told
  setFavorite: protectedProcedure
    .meta({ audit: false })
    .input(z.object({ id: objectId, favorite: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      await assertBoardRole(ctx.session.user.id, input.id, "observer");
      await setBoardFavorite(input.id, ctx.session.user.id, input.favorite);
    }),

  // Sections, lists and cards, nested in display order
  content: protectedProcedure.input(byId).query(async ({ ctx, input }) => {
    await assertBoardRole(ctx.session.user.id, input.id, "observer");
    return getBoardContent(input.id);
  }),

  archivedCards: protectedProcedure.input(byId).query(async ({ ctx, input }) => {
    await assertBoardRole(ctx.session.user.id, input.id, "observer");
    return listArchivedCards(input.id);
  }),

  /**
   * Live changes to a board, for everyone who has it open. Events only say what changed; the page refetches.
   * The first event is "ready": anything the page loaded before it may have missed a change.
   * The stream ends when the viewer loses access (removed from the board, or the board is deleted).
   */
  events: protectedProcedure
    .meta({ audit: false })
    .input(boardEventsInput)
    .subscription(async function* ({ ctx, input, signal }) {
      const userId = ctx.session.user.id;
      await assertBoardRole(userId, input.boardId, "observer");
      const stop = AbortSignal.any([shutdownSignal, ...(signal ? [signal] : [])]);

      try {
        for await (const event of listen<BoardEvent>(boardChannel(input.boardId), stop, { boardId: input.boardId, kind: "ready" })) {
          yield event;
          if (event.kind === "deleted") {
            return;
          }
          if (event.kind === "members") {
            const access = await getBoardAccess(userId, input.boardId).catch(() => null);
            if (access?.role == null) {
              return;
            }
          }
        }
      } catch (error) {
        if (!stop.aborted) {
          throw error;
        }
      } finally {
        if (input.clientId) {
          announceLeft(input.boardId, userId, input.clientId);
        }
      }
      if (shutdownSignal.aborted) {
        throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Server is shutting down" });
      }
    }),

  // Tells the board's other viewers where this tab is and what it's editing
  setPresence: protectedProcedure
    .meta({ audit: false })
    .input(boardPresenceInput)
    .mutation(async ({ ctx, input }) => {
      const { role } = await assertBoardRole(ctx.session.user.id, input.boardId, "observer");
      announcePresence(ctx.session.user, hasBoardRole(role, "member") ? input : { ...input, editing: null });
    }),

  create: protectedProcedure
    .input(createBoardInput)
    .mutation(({ ctx, input }) => createBoard(input, ctx.session.user.id)),

  update: protectedProcedure.input(updateBoardInput.extend(byId.shape)).mutation(async ({ ctx, input: { id, ...fields } }) => {
    await assertBoardRole(ctx.session.user.id, id, "admin");
    const board = await updateBoard(id, fields, ctx.session.user.id);
    notifyBoard(ctx, id, "board");
    return board;
  }),

  delete: protectedProcedure.input(byId).mutation(async ({ ctx, input }) => {
    await assertBoardRole(ctx.session.user.id, input.id, "admin");
    await deleteBoard(input.id);
    notifyBoard(ctx, input.id, "deleted");
  }),

  // Board-wide settings of a card feature (labels, custom fields, …); anyone who can edit cards can change them
  setFeatureSettings: protectedProcedure
    .meta({ audit: false })
    .input(setBoardFeatureSettingsInput)
    .mutation(async ({ ctx, input }) => {
      await assertBoardRole(ctx.session.user.id, input.boardId, "member");
      await setBoardFeatureSettings(input.boardId, input.feature, input.value, input.base);
      notifyBoard(ctx, input.boardId, "board");
    }),

  memberCandidates: protectedProcedure
    .input(z.object({ boardId: objectId, query: z.string().max(100).optional() }))
    .query(async ({ ctx, input }) => {
      await assertBoardRole(ctx.session.user.id, input.boardId, "admin");
      return listMemberCandidates(input.boardId, input.query);
    }),

  addMember: protectedProcedure.input(addBoardMemberInput).mutation(async ({ ctx, input }) => {
    await assertBoardRole(ctx.session.user.id, input.boardId, "admin");
    await addBoardMember(input, ctx.session.user.id);
    notifyBoard(ctx, input.boardId, "members");
  }),

  updateMember: protectedProcedure.input(updateBoardMemberInput).mutation(async ({ ctx, input }) => {
    await assertBoardRole(ctx.session.user.id, input.boardId, "admin");
    await updateBoardMemberRole(input);
    notifyBoard(ctx, input.boardId, "members");
  }),

  // Admins remove anyone; every member can remove themselves (leave the board)
  removeMember: protectedProcedure
    .input(z.object({ boardId: objectId, userId: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const self = input.userId === ctx.session.user.id;
      await assertBoardRole(ctx.session.user.id, input.boardId, self ? "observer" : "admin");
      await removeBoardMember(input.boardId, input.userId, ctx.session.user.id);
      notifyBoard(ctx, input.boardId, "members");
    }),
});
