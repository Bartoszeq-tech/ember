import {
  CARD_FEATURES,
  mergeChanges,
  readBoardFeatureSettings,
  type AddBoardMemberInput,
  type BoardRole,
  type CardFeatureWithSettings,
  type CreateBoardInput,
  type UpdateBoardInput,
} from "@ember/contracts";
import { BoardMemberModel, BoardModel, isDuplicateKeyError, withTransaction, type Board } from "@ember/db";
import { audit, auditNoop, diff, targets } from "../../core/audit/index.js";
import { auth } from "../../core/auth/index.js";
import { ConflictError, InvalidOperationError, NotFoundError } from "../../core/errors.js";
import { createDefaultSection, deleteBoardContent } from "./content.service.js";
import { assetUrl, claimAsset, deleteAssets, releaseAssets, type AssetRef } from "../../core/uploads/index.js";

type BoardDoc = Omit<Board, "banner"> & { _id: unknown; banner?: AssetRef | null; createdAt: Date; updatedAt: Date };

const BANNER = { path: "banner", select: "key" };

const refId = (value: unknown) => {
  if (value == null) {
    return null;
  }
  return typeof value === "object" && "_id" in value ? String(value._id) : String(value);
};

type UserProfile = { id: string; name: string; username: string | null; image: string | null; suspended: boolean };

const userRef = (user: { id: string; name?: string | null }) => ({ type: "user", id: user.id, label: user.name ?? null });

function toBoardDto(board: BoardDoc) {
  return {
    id: String(board._id),
    name: board.name,
    color: board.color,
    bannerUrl: assetUrl(board.banner),
    createdAt: board.createdAt.toISOString(),
    updatedAt: board.updatedAt.toISOString(),
  };
}

export async function loadProfiles(ids: string[]): Promise<Map<string, UserProfile>> {
  if (!ids.length) {
    return new Map();
  }
  const ctx = await auth.$context;
  const users = await ctx.adapter.findMany<{
    id: string;
    name: string;
    displayUsername?: string | null;
    username?: string | null;
    image?: string | null;
    suspended?: boolean | null;
  }>({ model: "user", where: [{ field: "id", operator: "in", value: [...new Set(ids)] }] });
  return new Map(
    users.map((user) => [
      user.id,
      {
        id: user.id,
        name: user.name,
        username: user.displayUsername ?? user.username ?? null,
        image: user.image ?? null,
        suspended: !!user.suspended,
      },
    ]),
  );
}

// Boards as tiles: most recently changed first, with a few member avatars
async function loadTiles(filter: Record<string, unknown>) {
  const boards = await BoardModel.find(filter).sort({ updatedAt: -1 }).populate(BANNER).lean<BoardDoc[]>();
  const members = await BoardMemberModel.find({ board: { $in: boards.map((board) => board._id) } }, "board userId").sort({ createdAt: 1 }).lean();
  const byBoard = new Map<string, string[]>();
  for (const member of members) {
    const key = String(member.board);
    const userIds = byBoard.get(key);
    if (userIds) userIds.push(member.userId);
    else byBoard.set(key, [member.userId]);
  }
  const shown = (board: BoardDoc) => (byBoard.get(String(board._id)) ?? []).slice(0, 5);
  const profiles = await loadProfiles(boards.flatMap(shown));

  return boards.map((board) => ({
    ...toBoardDto(board),
    memberCount: byBoard.get(String(board._id))?.length ?? 0,
    members: shown(board).flatMap((userId) => profiles.get(userId) ?? []),
  }));
}

// Boards the user belongs to
export async function listBoards(userId: string) {
  const memberships = await BoardMemberModel.find({ userId }, "board role favorite").lean();
  const tiles = await loadTiles({ _id: { $in: memberships.map((membership) => membership.board) } });
  const roles = new Map(memberships.map((membership) => [String(membership.board), membership.role as BoardRole]));

  const favorites = new Set(memberships.filter((membership) => membership.favorite).map((membership) => String(membership.board)));

  return tiles.map((tile) => ({ ...tile, role: roles.get(tile.id)!, favorite: favorites.has(tile.id) }));
}

// Every board the user doesn't belong to, for people who manage all of them
export async function listOtherBoards(userId: string) {
  return loadTiles({ _id: { $nin: await BoardMemberModel.distinct("board", { userId }) } });
}

export async function getBoard(board: BoardDoc, access: { role: BoardRole; member: boolean; favorite: boolean }) {
  const members = await BoardMemberModel.find({ board: board._id }).sort({ createdAt: 1 }).lean();
  const profiles = await loadProfiles(members.map((member) => member.userId));
  return {
    ...toBoardDto(board),
    myRole: access.role,
    isMember: access.member,
    favorite: access.favorite,
    featureSettings: readBoardFeatureSettings(board.featureSettings),
    members: members.flatMap((member) => {
      const profile = profiles.get(member.userId);
      // Members whose account was deleted are skipped; their membership is removed with the user
      return profile ? [{ ...profile, role: member.role as BoardRole, addedAt: member.createdAt.toISOString() }] : [];
    }),
  };
}

// Kept on the user's own membership, so it's personal and goes away when they leave the board
export async function setBoardFavorite(boardId: string, userId: string, favorite: boolean) {
  const { matchedCount } = await BoardMemberModel.updateOne({ board: boardId, userId }, { $set: { favorite } });
  if (!matchedCount) {
    throw new InvalidOperationError("Only members of a board can add it to their favorites");
  }
}

/**
 * Saves one card feature's board-wide settings, e.g. the board's labels. With `base`, the settings the editor
 * started from, changes others made since are kept; without it, the value replaces what's stored.
 */
export async function setBoardFeatureSettings(boardId: string, feature: CardFeatureWithSettings, value: unknown, base?: unknown) {
  // Two saves at once conflict in the database, and the later one is retried on top of the first
  await withTransaction(async () => {
    const board = await BoardModel.findById(boardId, "featureSettings").lean();
    if (!board) {
      throw new NotFoundError("Board");
    }
    let next = value;
    if (base !== undefined) {
      const merged = mergeChanges(base, value, readBoardFeatureSettings(board.featureSettings)[feature]);
      const parsed = CARD_FEATURES[feature].settings!.schema.safeParse(merged);
      if (!parsed.success) {
        throw new InvalidOperationError(parsed.error.issues[0]?.message ?? "These settings can't be saved");
      }
      next = parsed.data;
    }
    await BoardModel.updateOne({ _id: boardId }, { $set: { [`featureSettings.${feature}`]: next } });
  });
}

export async function createBoard(input: CreateBoardInput, userId: string) {
  return withTransaction(async () => {
    const board = await new BoardModel({ ...input, createdBy: userId }).save();
    await new BoardMemberModel({ board: board._id, userId, role: "admin", addedBy: userId }).save();
    await createDefaultSection(String(board._id));
    await audit("board.created", { target: targets.board(board), meta: { color: board.color } });
    return toBoardDto({ ...board.toObject(), banner: null });
  });
}

export async function updateBoard(id: string, { banner, ...fields }: UpdateBoardInput, userId: string) {
  const { dto, replaced } = await withTransaction(async () => {
    const board = await BoardModel.findById(id);
    if (!board) {
      throw new NotFoundError("Board");
    }
    const previousBanner = refId(board.banner);
    const before = { name: board.name, color: board.color, banner: previousBanner };
    board.set(fields);

    const replaced: string[] = [];
    if (banner !== undefined && banner !== previousBanner) {
      if (banner) {
        await claimAsset(banner, { purpose: "board.banner", targetId: id, userId });
      }
      if (previousBanner) {
        replaced.push(previousBanner);
      }
      board.set("banner", banner);
    }
    await releaseAssets(replaced);
    await board.save();

    const after = { name: board.name, color: board.color, banner: refId(board.banner) };
    const changes = diff(before, after, ["name", "color", "banner"]);
    if (changes.length) {
      await audit("board.updated", { target: targets.board(board), changes });
    } else {
      auditNoop();
    }
    const saved = await BoardModel.findById(id).populate(BANNER).lean<BoardDoc>();
    return { dto: toBoardDto(saved!), replaced };
  });

  // Files are removed only after the change is committed, so a rollback never points at a deleted image
  await deleteAssets(replaced);
  return dto;
}

export async function deleteBoard(id: string) {
  const images = await withTransaction(async () => {
    const board = await BoardModel.findOneAndDelete({ _id: id }).lean();
    if (!board) {
      throw new NotFoundError("Board");
    }
    const { deletedCount } = await BoardMemberModel.deleteMany({ board: id });
    const content = await deleteBoardContent(id);
    const images: unknown[] = [...content.images, ...(board.banner ? [String(board.banner)] : [])];
    await releaseAssets(images);
    await audit("board.deleted", { target: targets.board(board), meta: { membersRemoved: deletedCount, listsRemoved: content.lists, cardsRemoved: content.cards } });
    return images;
  });

  await deleteAssets(images);
}

// Active users who aren't on the board yet, for the "add member" picker
export async function listMemberCandidates(boardId: string, query: string | undefined) {
  const ctx = await auth.$context;
  const [users, members] = await Promise.all([
    ctx.internalAdapter.listUsers(undefined, undefined, { field: "name", direction: "asc" }),
    BoardMemberModel.distinct("userId", { board: boardId }),
  ]);
  const existing = new Set(members.map(String));
  const needle = query?.trim().toLowerCase();
  return users
    .map((user) => user as typeof user & { displayUsername?: string | null; username?: string | null; suspended?: boolean | null })
    .filter((user) => !user.suspended && !existing.has(user.id))
    .filter(
      (user) =>
        !needle ||
        [user.name, user.email, user.username ?? ""].some((value) => value.toLowerCase().includes(needle)),
    )
    .slice(0, 20)
    .map((user) => ({
      id: user.id,
      name: user.name,
      username: user.displayUsername ?? user.username ?? null,
      image: user.image ?? null,
    }));
}

async function findBoard(id: string) {
  const board = await BoardModel.findById(id, "name").lean();
  if (!board) {
    throw new NotFoundError("Board");
  }
  return board;
}

export async function addBoardMember({ boardId, userId, role }: AddBoardMemberInput, actorId: string) {
  const ctx = await auth.$context;
  const [board, user] = await Promise.all([findBoard(boardId), ctx.internalAdapter.findUserById(userId)]);
  if (!user || (user as typeof user & { suspended?: boolean | null }).suspended) {
    throw new NotFoundError("User");
  }
  try {
    await withTransaction(async () => {
      await new BoardMemberModel({ board: boardId, userId, role, addedBy: actorId }).save();
      await BoardModel.updateOne({ _id: boardId }, { $set: { updatedAt: new Date() } });
      await audit("board.member_added", { target: targets.board(board), meta: { user: userRef(user), role } });
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new ConflictError("This user is already a member of the board");
    }
    throw error;
  }
}

// Bumps the board inside the transaction so concurrent admin changes conflict instead of both passing the check
async function assertAdminRemains(boardId: string, exceptUserId: string) {
  await BoardModel.updateOne({ _id: boardId }, { $set: { updatedAt: new Date() } });
  const admins = await BoardMemberModel.countDocuments({ board: boardId, role: "admin", userId: { $ne: exceptUserId } });
  if (admins === 0) {
    throw new InvalidOperationError("A board needs at least one admin. Make someone else an admin first.");
  }
}

export async function updateBoardMemberRole({ boardId, userId, role }: AddBoardMemberInput) {
  const board = await findBoard(boardId);
  await withTransaction(async () => {
    const member = await BoardMemberModel.findOne({ board: boardId, userId });
    if (!member) {
      throw new NotFoundError("Board member");
    }
    if (member.role === role) {
      auditNoop();
      return;
    }
    if (member.role === "admin") {
      await assertAdminRemains(boardId, userId);
    }
    const from = member.role;
    member.role = role;
    await member.save();
    const user = (await loadProfiles([userId])).get(userId);
    await audit("board.member_role_changed", {
      target: targets.board(board),
      meta: { user: userRef({ id: userId, name: user?.name }) },
      changes: [{ field: "role", from, to: role }],
    });
  });
}

export async function removeBoardMember(boardId: string, userId: string, actorId: string) {
  const board = await findBoard(boardId);
  await withTransaction(async () => {
    const member = await BoardMemberModel.findOne({ board: boardId, userId });
    if (!member) {
      throw new NotFoundError("Board member");
    }
    if (member.role === "admin") {
      await assertAdminRemains(boardId, userId);
    }
    await member.deleteOne();
    if (userId === actorId) {
      await audit("board.left", { target: targets.board(board) });
    } else {
      const user = (await loadProfiles([userId])).get(userId);
      await audit("board.member_removed", {
        target: targets.board(board),
        meta: { user: userRef({ id: userId, name: user?.name }), role: member.role },
      });
    }
  });
}
