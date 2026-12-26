import { z } from "zod";
import { colorFrom, type CustomColor } from "./colors.js";
import { objectId } from "./common.js";

// Ordered around the color wheel, then the neutrals; the order is how pickers show them
export const BOARD_COLORS = [
  "orange",
  "amber",
  "lime",
  "emerald",
  "teal",
  "cyan",
  "sky",
  "blue",
  "indigo",
  "violet",
  "fuchsia",
  "pink",
  "rose",
  "red",
  "slate",
  "stone",
] as const;
export type BoardColor = (typeof BOARD_COLORS)[number] | CustomColor;
export const boardColor = colorFrom(BOARD_COLORS);
export const DEFAULT_BOARD_COLOR: BoardColor = "orange";

// Ordered from least to most access: observers can only look, members can work on the board, admins also manage it
export const BOARD_ROLES = ["observer", "member", "admin"] as const;
export type BoardRole = (typeof BOARD_ROLES)[number];

export const BOARD_NAME_MAX_LENGTH = 100;

// A whole board in one file (see the API's boards/transfer/archive.ts for the layout)
export const BOARD_ARCHIVE_EXTENSION = ".ember";
export const BOARD_ARCHIVE_CONTENT_TYPE = "application/vnd.ember.board";
export const MAX_BOARD_IMPORT_BYTES = 200 * 1024 * 1024;

export type BoardImportResult = {
  id: string;
  name: string;
  cards: number;
  members: number;
  images: number;
  // People in the file with no matching account here, and images that couldn't be read
  skipped: { people: number; images: number };
};

const boardName = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(BOARD_NAME_MAX_LENGTH, `Keep the name under ${BOARD_NAME_MAX_LENGTH} characters`);

export const createBoardInput = z.object({
  name: boardName,
  color: boardColor,
});

export const updateBoardInput = z.object({
  name: boardName.optional(),
  color: boardColor.optional(),
  // Id of an asset uploaded through POST /uploads with purpose "board.banner", or null to remove the banner
  banner: objectId.nullable().optional(),
});

export const addBoardMemberInput = z.object({
  boardId: objectId,
  userId: z.string().min(1),
  role: z.enum(BOARD_ROLES),
});

export const updateBoardMemberInput = addBoardMemberInput;

export type CreateBoardInput = z.infer<typeof createBoardInput>;
export type UpdateBoardInput = z.infer<typeof updateBoardInput>;
export type AddBoardMemberInput = z.infer<typeof addBoardMemberInput>;
export type UpdateBoardMemberInput = z.infer<typeof updateBoardMemberInput>;
