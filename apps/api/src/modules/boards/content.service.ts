import {
  CARD_FEATURES,
  cardFaces,
  mergeCardFeature,
  readCardFeatures,
  DEFAULT_SECTION_NAME,
  MAX_CARDS_PER_BOARD,
  MAX_LISTS_PER_BOARD,
  MAX_SECTIONS_PER_BOARD,
  type CardFeatureKey,
  type CreateCardInput,
  type CreateListInput,
  type CreateSectionInput,
} from "@ember/contracts";
import { BoardMemberModel, BoardModel, CardCommentModel, CardModel, CardReminderModel, ListModel, SectionModel, withTransaction } from "@ember/db";
import { releaseCardImages } from "./card-images.js";
import {
  logCard,
  logCardFeature,
  logCardMoved,
  logCardRenamed,
  logListDeleted,
  logSectionDeleted,
} from "./content.audit.js";
import { cardFeatureHooks } from "./content.hooks.js";
import type { Model, Types } from "mongoose";
import { ConflictError, InvalidOperationError, NotFoundError } from "../../core/errors.js";
import { deleteAssets } from "../../core/uploads/index.js";

/**
 * Items are ordered by a numeric `position`. A move only rewrites the moved item: it lands halfway between
 * its new neighbours. When repeated moves leave no room between two neighbours, the siblings are renumbered.
 */
const GAP = 1024;
const MIN_GAP = 1e-6;
const ORDER = { position: 1, _id: 1 } as const;

// Cards on the board. Archived ones stay in the collection, so anything reading "the board's cards" needs this
export const ACTIVE = { archivedAt: null } as const;

type Positioned = { _id: Types.ObjectId; position: number };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyModel = Model<any>;

// Where an item was dropped: right after `after` (null for first) when that one is still there, else at `index`
type Place = { index: number; after?: string | null };

async function positionAt(model: AnyModel, filter: Record<string, unknown>, { index, after: anchor }: Place, movingId?: string) {
  const query = movingId ? { ...filter, _id: { $ne: movingId } } : filter;
  const siblings = await model.find(query, "position").sort(ORDER).lean<Positioned[]>();
  const anchorIndex = anchor ? siblings.findIndex((sibling) => String(sibling._id) === anchor) : -1;
  const at = anchor === null ? 0 : anchorIndex !== -1 ? anchorIndex + 1 : Math.min(index, siblings.length);
  const before = siblings[at - 1]?.position;
  const after = siblings[at]?.position;

  if (before === undefined && after === undefined) return GAP;
  if (before === undefined) return after! - GAP;
  if (after === undefined) return before + GAP;
  if (after - before > MIN_GAP) return (before + after) / 2;

  // No room left: spread the siblings out again, leaving a free slot at `at`
  await model.bulkWrite(
    siblings.map((sibling, i) => ({
      updateOne: { filter: { _id: sibling._id }, update: { $set: { position: (i + (i >= at ? 2 : 1)) * GAP } } },
    })),
  );
  return (at + 1) * GAP;
}

async function nextPosition(model: AnyModel, filter: Record<string, unknown>) {
  const last = await model.findOne(filter, "position").sort({ position: -1 }).lean<Positioned>();
  return (last?.position ?? 0) + GAP;
}

async function assertBelowLimit(model: AnyModel, boardId: string, limit: number, what: string, filter: Record<string, unknown> = {}) {
  if ((await model.countDocuments({ board: boardId, ...filter })) >= limit) {
    throw new InvalidOperationError(`A board can have at most ${limit} ${what}`);
  }
}

// ---- Lookups: which board an item belongs to, for access checks --------------------------------------

async function boardOf(model: AnyModel, id: string, resource: string) {
  const doc = await model.findById(id, "board").lean<{ board: Types.ObjectId }>();
  if (!doc) {
    throw new NotFoundError(resource);
  }
  return String(doc.board);
}

export const sectionBoard = (id: string) => boardOf(SectionModel, id, "Section");
export const listBoard = (id: string) => boardOf(ListModel, id, "List");
export const cardBoard = (id: string) => boardOf(CardModel, id, "Card");

// For changes to a card: archived ones can be looked at, but have to be restored before they're edited
export async function editableCardBoard(id: string) {
  const card = await CardModel.findById(id, "board archivedAt").lean();
  if (!card) {
    throw new NotFoundError("Card");
  }
  if (card.archivedAt) {
    throw new InvalidOperationError("This card is archived. Restore it to make changes");
  }
  return String(card.board);
}

// ---- Reading -------------------------------------------------------------------------------------------

// How many comments each card of the board has; cards without any are left out
async function countComments(boardId: string) {
  // Aggregations don't turn strings into ids on their own
  const board = CardCommentModel.castObject({ board: boardId }).board;
  const counts = await CardCommentModel.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { board } },
    { $group: { _id: "$card", count: { $sum: 1 } } },
  ]);
  return new Map(counts.map(({ _id, count }) => [String(_id), count]));
}

// Everything on a board except archived cards, nested and in display order
export async function getBoardContent(boardId: string) {
  const [sections, lists, cards, comments] = await Promise.all([
    SectionModel.find({ board: boardId }, "name").sort(ORDER).lean(),
    ListModel.find({ board: boardId }, "section name").sort(ORDER).lean(),
    CardModel.find({ board: boardId, ...ACTIVE }, "list title done features").sort(ORDER).lean(),
    countComments(boardId),
  ]);

  type CardSummary = { id: string; title: string; done: boolean; comments: number; faces: ReturnType<typeof cardFaces> };
  const cardsByList = new Map<string, CardSummary[]>();
  for (const card of cards) {
    const key = String(card.list);
    const summary = {
      id: String(card._id),
      title: card.title,
      done: card.done ?? false,
      comments: comments.get(String(card._id)) ?? 0,
      faces: cardFaces(readCardFeatures(card.features)),
    };
    cardsByList.set(key, [...(cardsByList.get(key) ?? []), summary]);
  }
  const listsBySection = new Map<string, { id: string; name: string; cards: CardSummary[] }[]>();
  for (const list of lists) {
    const key = String(list.section);
    listsBySection.set(key, [
      ...(listsBySection.get(key) ?? []),
      { id: String(list._id), name: list.name, cards: cardsByList.get(String(list._id)) ?? [] },
    ]);
  }

  return {
    sections: sections.map((section) => ({
      id: String(section._id),
      name: section.name,
      lists: listsBySection.get(String(section._id)) ?? [],
    })),
  };
}

// Most cards the overview lists; past this it says there are more
const ASSIGNED_LIMIT = 100;

/**
 * Open cards assigned to the user, on boards they still belong to, for the overview. Each comes with where it
 * lives and its due date; the client groups them by due date.
 */
export async function listAssignedCards(userId: string) {
  const boardIds = (await BoardMemberModel.find({ userId }, "board").lean()).map((membership) => membership.board);
  if (!boardIds.length) return { cards: [], more: false };

  const found = await CardModel.find({ board: { $in: boardIds }, done: false, ...ACTIVE, "features.assignees": userId }, "board list title features")
    .sort({ updatedAt: -1 })
    .limit(ASSIGNED_LIMIT + 1)
    .lean();
  const cards = found.slice(0, ASSIGNED_LIMIT);
  const [boards, lists] = await Promise.all([
    BoardModel.find({ _id: { $in: [...new Set(cards.map((card) => String(card.board)))] } }, "name color").lean(),
    ListModel.find({ _id: { $in: [...new Set(cards.map((card) => String(card.list)))] } }, "name").lean(),
  ]);
  const boardById = new Map(boards.map((board) => [String(board._id), board]));
  const listNames = new Map(lists.map((list) => [String(list._id), list.name]));

  return {
    cards: cards.flatMap((card) => {
      const board = boardById.get(String(card.board));
      if (!board) return [];
      const features = readCardFeatures(card.features);
      return [
        {
          id: String(card._id),
          title: card.title,
          board: { id: String(board._id), name: board.name, color: board.color },
          list: listNames.get(String(card.list)) ?? "",
          due: features.dueDate ?? null,
          cover: features.cover?.color ?? null,
        },
      ];
    }),
    more: found.length > ASSIGNED_LIMIT,
  };
}

// ---- Sections ------------------------------------------------------------------------------------------

export async function createDefaultSection(boardId: string) {
  await SectionModel.create({ board: boardId, name: DEFAULT_SECTION_NAME, position: GAP });
}

export async function createSection({ boardId, name }: CreateSectionInput) {
  await assertBelowLimit(SectionModel, boardId, MAX_SECTIONS_PER_BOARD, "sections");
  const section = await SectionModel.create({ board: boardId, name, position: await nextPosition(SectionModel, { board: boardId }) });
  return { id: String(section._id), name: section.name };
}

export async function renameSection(id: string, name: string) {
  await SectionModel.updateOne({ _id: id }, { $set: { name } });
}

export async function moveSection(id: string, boardId: string, place: Place) {
  await withTransaction(async () => {
    const position = await positionAt(SectionModel, { board: boardId }, place, id);
    await SectionModel.updateOne({ _id: id }, { $set: { position } });
  });
}

// Card ids matching a filter, for cleaning up what belongs to cards before they're deleted
const cardIdsWhere = async (filter: Record<string, unknown>) =>
  (await CardModel.find(filter, "_id").lean()).map((card) => String(card._id));

// Removes what belongs to cards about to be deleted, in the same transaction; returns images to delete after it
async function releaseCards(cardIds: string[]) {
  await CardReminderModel.deleteMany({ card: { $in: cardIds } });
  await CardCommentModel.deleteMany({ card: { $in: cardIds } });
  return releaseCardImages(cardIds);
}

// Removes the section with all of its lists and their cards. Cards archived earlier stay in the archive
export async function deleteSection(id: string) {
  const { section, result, images } = await withTransaction(async () => {
    const lists = await ListModel.find({ section: id }, "_id").lean();
    const listIds = lists.map((list) => list._id);
    const images = await releaseCards(await cardIdsWhere({ list: { $in: listIds }, ...ACTIVE }));
    const { deletedCount: cards } = await CardModel.deleteMany({ list: { $in: listIds }, ...ACTIVE });
    await ListModel.deleteMany({ section: id });
    const section = await SectionModel.findOneAndDelete({ _id: id }).lean();
    return { section, result: { lists: listIds.length, cards }, images };
  });
  await deleteAssets(images);
  if (section) await logSectionDeleted(section, result);
  return result;
}

// ---- Lists ---------------------------------------------------------------------------------------------

export async function createList({ sectionId, name }: CreateListInput, boardId: string) {
  await assertBelowLimit(ListModel, boardId, MAX_LISTS_PER_BOARD, "lists");
  const list = await ListModel.create({
    board: boardId,
    section: sectionId,
    name,
    position: await nextPosition(ListModel, { section: sectionId }),
  });
  return { id: String(list._id), name: list.name };
}

export async function renameList(id: string, name: string) {
  await ListModel.updateOne({ _id: id }, { $set: { name } });
}

// Moves a list within its section or into another section of the same board
export async function moveList(id: string, boardId: string, sectionId: string, place: Place) {
  if ((await sectionBoard(sectionId)) !== boardId) {
    throw new NotFoundError("Section");
  }
  await withTransaction(async () => {
    const position = await positionAt(ListModel, { section: sectionId }, place, id);
    await ListModel.updateOne({ _id: id }, { $set: { section: sectionId, position } });
  });
}

// Cards archived from the list earlier stay in the archive
export async function deleteList(id: string) {
  const { list, result, images } = await withTransaction(async () => {
    const images = await releaseCards(await cardIdsWhere({ list: id, ...ACTIVE }));
    const { deletedCount: cards } = await CardModel.deleteMany({ list: id, ...ACTIVE });
    const list = await ListModel.findOneAndDelete({ _id: id }).lean();
    return { list, result: { cards }, images };
  });
  await deleteAssets(images);
  if (list) await logListDeleted(list, result.cards);
  return result;
}

// ---- Cards ---------------------------------------------------------------------------------------------

export async function createCard({ listId, title }: CreateCardInput, boardId: string, userId: string) {
  await assertBelowLimit(CardModel, boardId, MAX_CARDS_PER_BOARD, "cards", ACTIVE);
  const card = await CardModel.create({
    board: boardId,
    list: listId,
    title,
    position: await nextPosition(CardModel, { list: listId, ...ACTIVE }),
    createdBy: userId,
  });
  await logCard("card.created", card);
  return { id: String(card._id), title: card.title };
}

// With `base`, the title the editor started from, a rename by someone else in the meantime isn't overwritten
export async function updateCard(id: string, title: string, base?: string) {
  const unchanged = base === undefined ? {} : { title: { $in: [base, title] } };
  // Changes to a card use the version from before them, which this returns, to log what changed
  const before = await CardModel.findOneAndUpdate({ _id: id, ...unchanged }, { $set: { title } }).lean();
  if (!before) {
    if (await CardModel.exists({ _id: id })) {
      throw new ConflictError("Someone else renamed this card");
    }
    throw new NotFoundError("Card");
  }
  await logCardRenamed(before, title);
}

export async function setCardDone(id: string, done: boolean) {
  const before = await CardModel.findOneAndUpdate({ _id: id }, { $set: { done } }).lean();
  if (before && (before.done ?? false) !== done) {
    await logCard(done ? "card.completed" : "card.reopened", before);
  }
}

// Moves a card within its list or into any other list on the same board
export async function moveCard(id: string, boardId: string, listId: string, place: Place) {
  if ((await listBoard(listId)) !== boardId) {
    throw new NotFoundError("List");
  }
  const before = await withTransaction(async () => {
    const position = await positionAt(CardModel, { list: listId, ...ACTIVE }, place, id);
    return CardModel.findOneAndUpdate({ _id: id }, { $set: { list: listId, position } }).lean();
  });
  if (before) await logCardMoved(before, String(before.list), listId);
}

// Everything about one card, for its window
export async function getCard(id: string) {
  const card = await CardModel.findById(id).lean();
  if (!card) {
    throw new NotFoundError("Card");
  }
  const list = await ListModel.findById(card.list, "name section").lean();
  const section = list ? await SectionModel.findById(list.section, "name").lean() : null;
  return {
    id: String(card._id),
    title: card.title,
    done: card.done ?? false,
    archivedAt: card.archivedAt?.toISOString() ?? null,
    list: { id: String(card.list), name: list?.name ?? "" },
    section: { id: list ? String(list.section) : "", name: section?.name ?? "" },
    features: readCardFeatures(card.features),
    createdAt: card.createdAt.toISOString(),
    updatedAt: card.updatedAt.toISOString(),
  };
}

/**
 * Saves one feature's data on a card, or removes it with null. Only that feature's field is written,
 * so two people changing different features of the same card never overwrite each other. With `base`, what the
 * editor started from, the same goes for changes within one feature; see mergeCardFeature.
 */
export async function setCardFeature(id: string, feature: CardFeatureKey, value: unknown, base?: unknown) {
  // Two saves at once conflict in the database, and the later one is retried on top of the first
  const { card, previous, saved } = await withTransaction(async () => {
    const card = await CardModel.findById(id, "features title board").lean();
    if (!card) {
      throw new NotFoundError("Card");
    }
    const previous = readCardFeatures(card.features)[feature] ?? null;
    let next = value;
    if (base !== undefined) {
      const merged = mergeCardFeature(feature, base, value, previous);
      if (merged.conflict) {
        throw new ConflictError("Someone else changed this in the meantime");
      }
      next = merged.value;
      if (next !== null) {
        const parsed = CARD_FEATURES[feature].schema.safeParse(next);
        if (!parsed.success) {
          throw new InvalidOperationError(parsed.error.issues[0]?.message ?? "This change can't be saved");
        }
        next = parsed.data;
      }
    }
    const path = `features.${feature}`;
    await CardModel.updateOne({ _id: id }, next === null ? { $unset: { [path]: 1 } } : { $set: { [path]: next } });
    return { card, previous, saved: next };
  });
  await cardFeatureHooks[feature]?.afterSave?.(id, saved);
  await logCardFeature(card, feature, previous, saved);
}

// The board's archived cards, latest first, looking like they do on the board. At most as many as a board holds
export async function listArchivedCards(boardId: string) {
  const cards = await CardModel.find({ board: boardId, archivedAt: { $ne: null } }, "list title done features archivedAt")
    .sort({ archivedAt: -1, _id: -1 })
    .limit(MAX_CARDS_PER_BOARD)
    .lean();
  const [sections, lists, comments] = await Promise.all([
    SectionModel.find({ board: boardId }, "name").lean(),
    ListModel.find({ board: boardId }, "section name").lean(),
    countComments(boardId),
  ]);
  const sectionNames = new Map(sections.map((section) => [String(section._id), section.name]));
  const listById = new Map(
    lists.map((list) => [String(list._id), { id: String(list._id), name: list.name, section: sectionNames.get(String(list.section)) ?? "" }]),
  );
  return cards.map((card) => ({
    id: String(card._id),
    title: card.title,
    done: card.done ?? false,
    comments: comments.get(String(card._id)) ?? 0,
    faces: cardFaces(readCardFeatures(card.features)),
    archivedAt: card.archivedAt!.toISOString(),
    // Null when the list has been deleted since
    list: listById.get(String(card.list)) ?? null,
  }));
}

export async function archiveCard(id: string) {
  const card = await CardModel.findOneAndUpdate({ _id: id, ...ACTIVE }, { $set: { archivedAt: new Date() } }).lean();
  if (card) await logCard("card.archived", card);
  return { id };
}

// The board's first list in reading order, for cards whose own list is gone
async function firstList(boardId: string) {
  const sections = await SectionModel.find({ board: boardId }, "_id").sort(ORDER).lean();
  for (const section of sections) {
    const list = await ListModel.findOne({ section: section._id }, "name").sort(ORDER).lean();
    if (list) return list;
  }
  return null;
}

// Puts an archived card back where it was, or at the end of the board's first list when its list was deleted
export async function restoreCard(id: string, boardId: string) {
  const card = await CardModel.findById(id, "list archivedAt title board").lean();
  if (!card) {
    throw new NotFoundError("Card");
  }
  const own = await ListModel.findById(card.list, "name").lean();
  const list = own ?? (await firstList(boardId));
  if (!list) {
    throw new InvalidOperationError("Add a list to the board first, so the card has somewhere to go");
  }
  if (card.archivedAt) {
    await assertBelowLimit(CardModel, boardId, MAX_CARDS_PER_BOARD, "cards", ACTIVE);
    const moved = own ? {} : { list: list._id, position: await nextPosition(CardModel, { list: list._id, ...ACTIVE }) };
    await CardModel.updateOne({ _id: id }, { $set: { archivedAt: null, ...moved } });
    await logCard("card.restored", card);
  }
  return { list: list.name };
}

export async function deleteCard(id: string) {
  const { card, images } = await withTransaction(async () => {
    const images = await releaseCards([id]);
    const card = await CardModel.findOneAndDelete({ _id: id }).lean();
    return { card, images };
  });
  await deleteAssets(images);
  if (card) await logCard("card.deleted", card);
}

// Used inside the transaction that deletes a whole board; delete the returned images once it commits
export async function deleteBoardContent(boardId: string) {
  const images = await releaseCards(await cardIdsWhere({ board: boardId }));
  const [cards, lists, sections] = await Promise.all([
    CardModel.deleteMany({ board: boardId }),
    ListModel.deleteMany({ board: boardId }),
    SectionModel.deleteMany({ board: boardId }),
  ]);
  return { cards: cards.deletedCount, lists: lists.deletedCount, sections: sections.deletedCount, images };
}
