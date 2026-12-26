import { BOARD_ROLES, type BoardRole } from "@ember/contracts";
import { BoardMemberModel, BoardModel } from "@ember/db";
import { NotFoundError, ForbiddenError } from "../../core/errors.js";
import { can } from "../../core/rbac/can.js";

const rank = (role: BoardRole) => BOARD_ROLES.indexOf(role);

export function hasBoardRole(role: BoardRole | null, required: BoardRole) {
  return role !== null && rank(role) >= rank(required);
}

/**
 * The user's role on a board. Users holding "boards.manage" act as board admins everywhere, so they're
 * reported as "admin" even without a membership; `member` tells the two apart.
 */
export async function getBoardAccess(userId: string, boardId: string) {
  const [board, membership] = await Promise.all([
    BoardModel.findById(boardId).populate<{ banner: { _id: unknown; key: string } | null }>("banner", "key").lean(),
    BoardMemberModel.findOne({ board: boardId, userId }, "role favorite").lean(),
  ]);
  if (!board) {
    throw new NotFoundError("Board");
  }
  const memberRole = (membership?.role as BoardRole | undefined) ?? null;
  const override = await can(userId, "boards.manage");
  return { board, member: memberRole !== null, favorite: membership?.favorite ?? false, role: override ? "admin" : memberRole } as const;
}

// Boards the user may add people to: the ones they're an admin of, or all of them with "boards.manage"
export async function listManagedBoards(userId: string) {
  const everywhere = await can(userId, "boards.manage");
  const filter = everywhere ? {} : { _id: { $in: await BoardMemberModel.distinct("board", { userId, role: "admin" }) } };
  const boards = await BoardModel.find(filter, "name color").collation({ locale: "en" }).sort({ name: 1 }).lean();
  return boards.map((board) => ({ id: String(board._id), name: board.name, color: board.color }));
}

// Boards the user can't open are reported as missing, so their existence doesn't leak
export async function assertBoardRole(userId: string, boardId: string, required: BoardRole) {
  const access = await getBoardAccess(userId, boardId);
  if (access.role === null) {
    throw new NotFoundError("Board");
  }
  if (!hasBoardRole(access.role, required)) {
    throw new ForbiddenError(required === "admin" ? "Only board admins can do this" : "You can only view this board");
  }
  return access;
}
