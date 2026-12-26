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
// The item it was dropped right after (null for the first place). Used over `index` when it's still there, since
// others may have added or removed items meanwhile
const after = objectId.nullable().optional();

export const createSectionInput = z.object({ boardId: objectId, name: sectionName });
export const renameSectionInput = z.object({ id: objectId, name: sectionName });
export const moveSectionInput = z.object({ id: objectId, index, after });

export const createListInput = z.object({ sectionId: objectId, name: listName });
export const renameListInput = z.object({ id: objectId, name: listName });
export const moveListInput = z.object({ id: objectId, sectionId: objectId, index, after });

export const createCardInput = z.object({ listId: objectId, title: cardTitle });
export const updateCardInput = z.object({
  id: objectId,
  title: cardTitle,
  // The title the editor started from; saving fails with a conflict if someone changed it since
  base: z.string().optional(),
});
export const moveCardInput = z.object({ id: objectId, listId: objectId, index, after });
// Every card is either open or done; features (due dates, the calendar) read this rather than keeping their own
export const setCardDoneInput = z.object({ id: objectId, done: z.boolean() });

/**
 * Pushed to everyone viewing a board when something on it changes.
 * `clientId` is the browser tab that made the change, so it can skip refetching what it already shows.
 */
export type BoardChangeKind = "content" | "board" | "members" | "deleted";
export type BoardChangeEvent = {
  boardId: string;
  kind: BoardChangeKind;
  actorId: string | null;
  clientId: string | null;
  // The card that changed, when it was a single one
  cardId?: string;
};

/**
 * Someone with the board open, one per browser tab. `editing` names what they're typing in: a target like "title",
 * "description" or "checklist:<item id>" of the card in `cardId`, or "list:<id>" / "section:<id>" on the board.
 */
export type BoardPresence = {
  clientId: string;
  user: { id: string; name: string; image: string | null };
  cardId: string | null;
  editing: string | null;
};

/**
 * The live stream of a board. Besides changes:
 * "ready" says events flow from here on, so whatever was loaded earlier should be refreshed;
 * "presence" is a tab saying where it is (`hello`: it just joined and wants to hear from the others);
 * "left" is a tab that closed the board.
 */
export type BoardEvent =
  | BoardChangeEvent
  | { boardId: string; kind: "ready" }
  | { boardId: string; kind: "presence"; hello: boolean; presence: BoardPresence }
  | { boardId: string; kind: "left"; userId: string; clientId: string };

const clientId = z.string().regex(/^[\w.-]{1,64}$/);

export const boardEventsInput = z.object({ boardId: objectId, clientId: clientId.optional() });

export const boardPresenceInput = z.object({
  boardId: objectId,
  clientId,
  cardId: objectId.nullable(),
  editing: z
    .string()
    .regex(/^[\w-]+(:[\w-]+)?$/)
    .max(100)
    .nullable(),
  hello: z.boolean().default(false),
});
export type BoardPresenceInput = z.infer<typeof boardPresenceInput>;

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
