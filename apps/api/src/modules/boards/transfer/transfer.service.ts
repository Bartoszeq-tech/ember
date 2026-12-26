import { ObjectId } from "mongodb";
import { z } from "zod";
import {
  BOARD_NAME_MAX_LENGTH,
  BOARD_ROLES,
  boardColor,
  CARD_TITLE_MAX_LENGTH,
  COMMENT_MAX_LENGTH,
  DEFAULT_BOARD_COLOR,
  LIST_NAME_MAX_LENGTH,
  MAX_CARDS_PER_BOARD,
  MAX_LISTS_PER_BOARD,
  MAX_SECTIONS_PER_BOARD,
  readBoardFeatureSettings,
  readCardFeatures,
  SECTION_NAME_MAX_LENGTH,
  type BoardImportResult,
  type BoardRole,
  type CardFeatures,
} from "@ember/contracts";
import { ACTIVE } from "../content.service.js";
import { AssetModel, BoardMemberModel, BoardModel, CardCommentModel, CardModel, ListModel, SectionModel, withTransaction } from "@ember/db";
import { audit, targets } from "../../../core/audit/index.js";
import { auth } from "../../../core/auth/index.js";
import { NotFoundError } from "../../../core/errors.js";
import { storage } from "../../../core/storage/index.js";
import { assetUrl, deleteAssets, InvalidImageError, releaseAssets, storeImage } from "../../../core/uploads/index.js";
import { ARCHIVE_VERSION, decodeArchive, encodeArchive, InvalidArchiveError } from "./archive.js";

/**
 * Turns a board into a .ember archive and back. The manifest is the board as plain data, made portable:
 *
 * - order replaces positions: sections, lists and cards are listed top to bottom, left to right
 * - people (members and assignees) are listed once, by email, and cards refer to them by index; an import
 *   matches them to accounts on the receiving instance
 * - card links refer to other cards by their index in reading order
 * - comments go with their card, oldest first, with just the name of who wrote them. An import keeps that name but
 *   never links it to an account: a file could claim anyone said anything
 * - images are blobs referred to by index: the banner by number, images in descriptions and comments as "ember-asset:<n>"
 * - empty values are left out (a card that isn't done has no "done", a card with no features no "f")
 *
 * Labels and custom fields use ids local to the board, so they carry over as they are.
 */

const GAP = 1024;
const ORDER = { position: 1, _id: 1 } as const;
const ASSET_REF = /ember-asset:(\d+)/g;
// Storage keys of images in descriptions and comments (see card-images.ts)
const CARD_IMAGE_KEY = /card\/image\/[0-9a-f-]{36}\.webp/g;
const MAX_PEOPLE = 2000;
const MAX_ASSETS = 10_000;

const name = (max: number) => z.string().trim().min(1).max(max);
const index = z.number().int().nonnegative();

const manifestSchema = z.object({
  v: z.number().int().min(1).max(ARCHIVE_VERSION),
  exportedAt: z.string().optional(),
  board: z.object({
    name: name(BOARD_NAME_MAX_LENGTH),
    color: z.string().optional(),
    banner: index.nullable().optional(),
    settings: z.unknown().optional(),
  }),
  // Role is null for people who are assignees but no longer members
  people: z
    .array(z.object({ email: z.string().max(320), name: z.string().max(200), role: z.enum(BOARD_ROLES).nullable() }))
    .max(MAX_PEOPLE)
    .default([]),
  sections: z
    .array(
      z.object({
        name: name(SECTION_NAME_MAX_LENGTH),
        lists: z.array(
          z.object({
            name: name(LIST_NAME_MAX_LENGTH),
            cards: z.array(
              z.object({
                title: name(CARD_TITLE_MAX_LENGTH),
                done: z.boolean().optional(),
                f: z.record(z.string(), z.unknown()).optional(),
                comments: z
                  .array(z.object({ by: z.string().max(200), at: z.string().datetime(), text: z.string().trim().min(1).max(COMMENT_MAX_LENGTH * 2) }))
                  .optional(),
              }),
            ),
          }),
        ),
      }),
    )
    .min(1)
    .max(MAX_SECTIONS_PER_BOARD),
  // Byte length of each blob, in the order they're stored
  assets: z.array(index).max(MAX_ASSETS).default([]),
});

type Manifest = z.infer<typeof manifestSchema>;
type ManifestCard = Manifest["sections"][number]["lists"][number]["cards"][number];

type UserRecord = { id: string; email: string; name: string; suspended?: boolean | null };

async function findUsers(field: "id" | "email", values: string[]) {
  if (!values.length) {
    return [];
  }
  const ctx = await auth.$context;
  return ctx.adapter.findMany<UserRecord>({ model: "user", where: [{ field, operator: "in", value: [...new Set(values)] }] });
}

function groupBy<T>(items: T[], keyOf: (item: T) => string) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}

// ---------------------------------------------------------------------------------------------------------
// Export

export async function exportBoard(boardId: string, { images = true }: { images?: boolean } = {}) {
  const board = await BoardModel.findById(boardId).populate<{ banner: { key: string } | null }>("banner", "key").lean();
  if (!board) {
    throw new NotFoundError("Board");
  }
  const [sections, lists, cards, members, comments] = await Promise.all([
    SectionModel.find({ board: boardId }, "name").sort(ORDER).lean(),
    ListModel.find({ board: boardId }, "section name").sort(ORDER).lean(),
    CardModel.find({ board: boardId, ...ACTIVE }, "list title done features").sort(ORDER).lean(),
    BoardMemberModel.find({ board: boardId }, "userId role").sort({ createdAt: 1 }).lean(),
    CardCommentModel.find({ board: boardId }, "card author importedAuthor text createdAt").sort({ _id: 1 }).lean(),
  ]);
  const commentsByCard = groupBy(comments, (comment) => String(comment.card));

  // Cards in reading order, which is also how links refer to them
  const cardsByList = groupBy(cards, (card) => String(card.list));
  const listsBySection = groupBy(lists, (list) => String(list.section));
  const ordered = sections.flatMap((section) =>
    (listsBySection.get(String(section._id)) ?? []).flatMap((list) => cardsByList.get(String(list._id)) ?? []),
  );
  const cardIndex = new Map(ordered.map((card, i) => [String(card._id), i]));
  const features = new Map(ordered.map((card) => [String(card._id), readCardFeatures(card.features)]));

  // Members first, then assignees who have since left the board
  const roles = new Map(members.map((member) => [member.userId, member.role as BoardRole]));
  const assigneeIds = [...features.values()].flatMap((value) => value.assignees ?? []);
  const userIds = [...new Set([...roles.keys(), ...assigneeIds])];
  const users = new Map((await findUsers("id", [...userIds, ...comments.flatMap((comment) => comment.author ?? [])])).map((user) => [user.id, user]));
  const people = userIds.flatMap((id) => {
    const user = users.get(id);
    return user ? [{ id, email: user.email, name: user.name, role: roles.get(id) ?? null }] : [];
  });
  const personIndex = new Map(people.map((person, i) => [person.id, i]));

  const blobs: Buffer[] = [];
  const addBlob = async (key: string) => {
    const body = images ? await storage.get(key) : null;
    if (!body) {
      return null;
    }
    blobs.push(body);
    return blobs.length - 1;
  };

  const banner = board.banner ? await addBlob(board.banner.key) : null;

  // Images in the text that are this board's own uploads; anything else (pasted links) stays a plain URL
  const texts = [
    ...[...features.values()].map((value) => value.description ?? ""),
    ...ordered.flatMap((card) => (commentsByCard.get(String(card._id)) ?? []).map((comment) => comment.text)),
  ];
  const imageKeys = texts.flatMap((text) => text.match(CARD_IMAGE_KEY) ?? []);
  const storedKeys = new Set(
    imageKeys.length && images
      ? (await AssetModel.find({ purpose: "card.image", key: { $in: imageKeys } }, "key").lean()).map((asset) => asset.key)
      : [],
  );

  async function exportText(text: string) {
    let result = text;
    for (const key of new Set(text.match(CARD_IMAGE_KEY) ?? [])) {
      const blob = storedKeys.has(key) ? await addBlob(key) : null;
      if (blob !== null) {
        result = result.replaceAll(storage.url(key), `ember-asset:${blob}`);
      }
    }
    return result;
  }

  async function exportComments(cardId: string) {
    const exported = [];
    for (const comment of commentsByCard.get(cardId) ?? []) {
      const by = (comment.author && users.get(comment.author)?.name) || comment.importedAuthor || "Deleted user";
      exported.push({ by: by.slice(0, 200), at: comment.createdAt.toISOString(), text: await exportText(comment.text) });
    }
    return exported;
  }

  async function exportFeatures(card: (typeof ordered)[number]): Promise<Record<string, unknown> | undefined> {
    const value: Record<string, unknown> = { ...features.get(String(card._id)) };
    if (Array.isArray(value.assignees)) {
      value.assignees = (value.assignees as string[]).flatMap((id) => personIndex.get(id) ?? []);
    }
    if (Array.isArray(value.links)) {
      value.links = (value.links as { cardId: string; type: string; oneWay?: true }[]).flatMap((link) => {
        const target = cardIndex.get(link.cardId);
        return target === undefined ? [] : [{ card: target, type: link.type, ...(link.oneWay && { oneWay: true }) }];
      });
    }
    if (typeof value.description === "string") {
      value.description = await exportText(value.description);
    }
    for (const [key, entry] of Object.entries(value)) {
      if (entry === undefined || (Array.isArray(entry) && entry.length === 0)) delete value[key];
    }
    return Object.keys(value).length ? value : undefined;
  }

  const exportedSections = [];
  for (const section of sections) {
    const exportedLists = [];
    for (const list of listsBySection.get(String(section._id)) ?? []) {
      const exportedCards = [];
      for (const card of cardsByList.get(String(list._id)) ?? []) {
        const f = await exportFeatures(card);
        const comments = await exportComments(String(card._id));
        exportedCards.push({ title: card.title, ...(card.done && { done: true }), ...(f && { f }), ...(comments.length && { comments }) });
      }
      exportedLists.push({ name: list.name, cards: exportedCards });
    }
    exportedSections.push({ name: section.name, lists: exportedLists });
  }

  const manifest = {
    v: ARCHIVE_VERSION,
    exportedAt: new Date().toISOString(),
    board: { name: board.name, color: board.color, banner, settings: readBoardFeatureSettings(board.featureSettings) },
    people: people.map(({ email, name, role }) => ({ email, name, role })),
    sections: exportedSections,
    assets: blobs.map((blob) => blob.length),
  } satisfies Manifest;

  await audit("board.exported", {
    target: targets.board(board),
    meta: { cards: ordered.length, images: blobs.length },
  });

  return { name: board.name, file: encodeArchive(manifest, blobs) };
}

// ---------------------------------------------------------------------------------------------------------
// Import

function readManifest(raw: unknown): Manifest {
  const parsed = manifestSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue?.path.length ? ` (at ${issue.path.join(".")})` : "";
    throw new InvalidArchiveError(`The board data in this file isn't valid${where}`);
  }
  const manifest = parsed.data;
  const lists = manifest.sections.flatMap((section) => section.lists);
  if (lists.length > MAX_LISTS_PER_BOARD) {
    throw new InvalidArchiveError(`The board has more than ${MAX_LISTS_PER_BOARD} lists`);
  }
  if (lists.reduce((total, list) => total + list.cards.length, 0) > MAX_CARDS_PER_BOARD) {
    throw new InvalidArchiveError(`The board has more than ${MAX_CARDS_PER_BOARD} cards`);
  }
  return manifest;
}

type ImportOptions = { userId: string; restoreMembers: boolean };

export async function importBoard(file: Buffer, { userId, restoreMembers }: ImportOptions): Promise<BoardImportResult> {
  const archive = decodeArchive(file);
  const manifest = readManifest(archive.manifest);

  // Where each blob starts; together they have to fill the blob section exactly
  const offsets: number[] = [];
  let end = 0;
  for (const length of manifest.assets) {
    offsets.push(end);
    end += length;
  }
  if (end !== archive.blobBytes) {
    throw new InvalidArchiveError("The file is incomplete or damaged");
  }
  const blob = (i: number) => (i < manifest.assets.length ? archive.blob(offsets[i]!, manifest.assets[i]!) : null);

  // People become accounts here by email. The importer is always themselves; others only when restoring members
  const [importer] = await findUsers("id", [userId]);
  if (!importer) {
    throw new NotFoundError("User");
  }
  const emails = manifest.people.map((person) => person.email.trim().toLowerCase());
  const accounts = new Map(
    (restoreMembers ? await findUsers("email", emails) : [importer])
      .filter((user) => user.id === userId || !user.suspended)
      .map((user) => [user.email.toLowerCase(), user]),
  );
  const personUser = new Map<number, string>();
  const memberRoles = new Map<string, BoardRole>([[userId, "admin"]]);
  manifest.people.forEach((person, i) => {
    const account = accounts.get(emails[i]!);
    if (!account) {
      return;
    }
    personUser.set(i, account.id);
    if (person.role && !memberRoles.has(account.id)) {
      memberRoles.set(account.id, person.role);
    }
  });
  // Assignees have to be members, so people who aren't stay off the cards
  const assignable = (i: number) => {
    const id = personUser.get(i);
    return id && memberRoles.has(id) ? [id] : [];
  };

  // Ids are made up front so images can be stored for their card before anything is written
  const boardId = new ObjectId();
  // Positions are spaced like new items get them, in the order the file lists them
  const sections = manifest.sections.map((section, i) => ({ ...section, id: new ObjectId(), position: (i + 1) * GAP }));
  const lists = sections.flatMap((section) =>
    section.lists.map((list, i) => ({ ...list, id: new ObjectId(), sectionId: section.id, position: (i + 1) * GAP })),
  );
  const cards = lists.flatMap((list) =>
    list.cards.map((card, i) => ({ ...card, id: new ObjectId(), listId: list.id, position: (i + 1) * GAP })),
  );

  const stored: unknown[] = [];
  let skippedImages = 0;
  async function storeBlob(i: number, purpose: "board.banner" | "card.image", targetId: string) {
    const body = blob(i);
    if (!body) {
      skippedImages++;
      return null;
    }
    try {
      const asset = await storeImage(body, { purpose, targetId, userId, attached: true });
      stored.push(asset._id);
      return asset;
    } catch (error) {
      if (error instanceof InvalidImageError) {
        skippedImages++;
        return null;
      }
      throw error;
    }
  }

  async function importText(text: string, cardId: string) {
    const urls = new Map<string, string>();
    for (const [, ref] of text.matchAll(ASSET_REF)) {
      if (!urls.has(ref!)) {
        const asset = await storeBlob(Number(ref), "card.image", cardId);
        urls.set(ref!, asset ? assetUrl(asset)! : "");
      }
    }
    return text.replace(ASSET_REF, (_, ref: string) => urls.get(ref) ?? "");
  }

  async function importFeatures(card: ManifestCard, cardId: string): Promise<CardFeatures> {
    const value: Record<string, unknown> = { ...card.f };
    if (Array.isArray(value.assignees)) {
      value.assignees = [...new Set(value.assignees.flatMap((i) => (typeof i === "number" ? assignable(i) : [])))];
    }
    if (Array.isArray(value.links)) {
      value.links = value.links.flatMap((link: { card?: unknown; type?: unknown; oneWay?: unknown }) => {
        const target = typeof link?.card === "number" ? cards[link.card] : undefined;
        return target && target.id.toString() !== cardId
          ? [{ cardId: target.id.toString(), type: link.type, ...(link.oneWay === true && { oneWay: true }) }]
          : [];
      });
    }
    if (typeof value.description === "string") {
      value.description = await importText(value.description, cardId);
    }
    // Same checks as saving a feature by hand; anything that doesn't pass is left out
    return readCardFeatures(value);
  }

  try {
    const banner = manifest.board.banner != null ? await storeBlob(manifest.board.banner, "board.banner", String(boardId)) : null;
    const cardFeatures: CardFeatures[] = [];
    for (const card of cards) {
      cardFeatures.push(await importFeatures(card, card.id.toString()));
    }
    const comments: { _id: ObjectId; board: ObjectId; card: ObjectId; importedAuthor: string; text: string; createdAt: Date }[] = [];
    for (const card of cards) {
      for (const { by, at, text } of card.comments ?? []) {
        comments.push({
          _id: new ObjectId(),
          board: boardId,
          card: card.id,
          importedAuthor: by.trim() || "Someone",
          text: await importText(text, card.id.toString()),
          createdAt: new Date(Math.min(Date.parse(at), Date.now())),
        });
      }
    }

    const color = boardColor.catch(DEFAULT_BOARD_COLOR).parse(manifest.board.color);

    const board = await withTransaction(async () => {
      const board = await new BoardModel({
        _id: boardId,
        name: manifest.board.name,
        color,
        banner: banner?._id ?? null,
        featureSettings: readBoardFeatureSettings(manifest.board.settings),
        createdBy: userId,
      }).save();
      await BoardMemberModel.insertMany(
        [...memberRoles].map(([memberId, role]) => ({ board: boardId, userId: memberId, role, addedBy: userId })),
      );
      await SectionModel.insertMany(
        sections.map((section) => ({ _id: section.id, board: boardId, name: section.name, position: section.position })),
      );
      await ListModel.insertMany(
        lists.map((list) => ({
          _id: list.id,
          board: boardId,
          section: list.sectionId,
          name: list.name,
          position: list.position,
        })),
      );
      await CardModel.insertMany(
        cards.map((card, i) => ({
          _id: card.id,
          board: boardId,
          list: card.listId,
          title: card.title,
          done: card.done ?? false,
          position: card.position,
          createdBy: userId,
          features: cardFeatures[i],
        })),
      );
      await CardCommentModel.insertMany(comments);
      await audit("board.created", {
        target: targets.board(board),
        meta: { color, imported: true, cards: cards.length, members: memberRoles.size },
      });
      return board;
    });

    return {
      id: String(board._id),
      name: board.name,
      cards: cards.length,
      members: memberRoles.size,
      images: stored.length,
      skipped: { people: manifest.people.length - personUser.size, images: skippedImages },
    };
  } catch (error) {
    // Nothing points at the stored images if the board wasn't created
    await releaseAssets(stored);
    await deleteAssets(stored);
    throw error;
  }
}
