import { z } from "zod";
import { objectId } from "./common.js";

// A board is split into sections; each section holds lists side by side, and each list holds cards
export const SECTION_NAME_MAX_LENGTH = 100;
export const LIST_NAME_MAX_LENGTH = 100;
export const CARD_TITLE_MAX_LENGTH = 500;

export const MAX_SECTIONS_PER_BOARD = 50;
export const MAX_LISTS_PER_BOARD = 300;
export const MAX_CARDS_PER_BOARD = 5000;

// Name of the section every new board starts with
export const DEFAULT_SECTION_NAME = "General";

const text = (max: number, what: string) =>
  z
    .string()
    .trim()
    .min(1, `${what} is required`)
    .max(max, `Keep it under ${max} characters`);

const sectionName = text(SECTION_NAME_MAX_LENGTH, "Name");
const listName = text(LIST_NAME_MAX_LENGTH, "Name");
const cardTitle = text(CARD_TITLE_MAX_LENGTH, "Title");
// Position among the destination's items, counted without the item being moved
const index = z.number().int().min(0);

export const createSectionInput = z.object({ boardId: objectId, name: sectionName });
export const renameSectionInput = z.object({ id: objectId, name: sectionName });
export const moveSectionInput = z.object({ id: objectId, index });

export const createListInput = z.object({ sectionId: objectId, name: listName });
export const renameListInput = z.object({ id: objectId, name: listName });
export const moveListInput = z.object({ id: objectId, sectionId: objectId, index });

export const createCardInput = z.object({ listId: objectId, title: cardTitle });
export const updateCardInput = z.object({ id: objectId, title: cardTitle });
export const moveCardInput = z.object({ id: objectId, listId: objectId, index });
// Every card is either open or done; features (due dates, the calendar) read this rather than keeping their own
export const setCardDoneInput = z.object({ id: objectId, done: z.boolean() });

/**
 * Pushed to everyone viewing a board when something on it changes.
 * `clientId` is the browser tab that made the change, so it can skip refetching what it already shows.
 */
export const BOARD_EVENT_KINDS = ["content", "board", "members", "deleted"] as const;
export type BoardEventKind = (typeof BOARD_EVENT_KINDS)[number];
export type BoardEvent = {
  boardId: string;
  kind: BoardEventKind;
  actorId: string | null;
  clientId: string | null;
};

// Request header carrying the tab's id; see BoardEvent
export const CLIENT_ID_HEADER = "x-ember-client";

export type CreateSectionInput = z.infer<typeof createSectionInput>;
export type RenameSectionInput = z.infer<typeof renameSectionInput>;
export type MoveSectionInput = z.infer<typeof moveSectionInput>;
export type CreateListInput = z.infer<typeof createListInput>;
export type RenameListInput = z.infer<typeof renameListInput>;
export type MoveListInput = z.infer<typeof moveListInput>;
export type CreateCardInput = z.infer<typeof createCardInput>;
export type UpdateCardInput = z.infer<typeof updateCardInput>;
export type MoveCardInput = z.infer<typeof moveCardInput>;
export type SetCardDoneInput = z.infer<typeof setCardDoneInput>;
