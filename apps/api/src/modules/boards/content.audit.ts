import { sameValue, type AuditAction, type CardFeatureKey, type CardFeatureValue } from "@ember/contracts";
import { AuditEventModel, BoardModel, CardModel, ListModel } from "@ember/db";
import { audit, currentLog, diff, getAuditScope, type AuditChange, type AuditTarget } from "../../core/audit/index.js";
import { auth } from "../../core/auth/index.js";

/**
 * What ends up in the activity log when a board's content changes. The aim is to answer "what happened to this
 * card, and who did it?" without recording every click:
 * - logged with details: creating, renaming, finishing, archiving and deleting cards, moving them to another list,
 *   their due dates and assignees, comments being added or deleted (without their text), and deleting lists or
 *   sections along with their cards;
 * - logged as "edited", at most once in a while per person: everything else on a card, without its content;
 * - left out: reordering, cover colors, and creating, renaming or moving lists and sections.
 *
 * Call these after the change is saved. They never throw: a change mustn't fail because it couldn't be logged.
 */

type CardRef = { _id: unknown; title: string; board: unknown };
type Details = { changes?: AuditChange[]; meta?: Record<string, unknown> };

// Ticking off a checklist or a few rounds of edits to a description make one event
const EDIT_WINDOW_MS = 10 * 60 * 1000;
const NOT_LOGGED = new Set<CardFeatureKey>(["cover"]);

async function safely(what: string, write: () => Promise<void>) {
  try {
    await write();
  } catch (error) {
    currentLog().error({ err: error, what }, "Could not log a board change");
  }
}

// Everything here names its board, which decides who may see the event (see listActivity)
async function record(action: AuditAction, boardId: unknown, target: AuditTarget, { changes, meta }: Details = {}) {
  const board = await BoardModel.findById(boardId, "name").lean();
  await audit(action, { target, changes, meta: { ...meta, board: { type: "board", id: String(boardId), label: board?.name ?? null } } });
}

const recordCard = (action: AuditAction, card: CardRef, details?: Details) =>
  record(action, card.board, { type: "card", id: String(card._id), label: card.title }, details);

type CardAction = "card.created" | "card.completed" | "card.reopened" | "card.archived" | "card.restored" | "card.deleted";

export const logCard = (action: CardAction, card: CardRef) => safely(action, () => recordCard(action, card));

export const logCardRenamed = (card: CardRef, title: string) =>
  safely("card.renamed", async () => {
    const changes = diff({ title: card.title }, { title }, ["title"]);
    if (changes.length) await recordCard("card.renamed", { ...card, title }, { changes });
  });

export const logCardMoved = (card: CardRef, fromListId: string, toListId: string) =>
  safely("card.moved", async () => {
    if (fromListId === toListId) return;
    const lists = await ListModel.find({ _id: { $in: [fromListId, toListId] } }, "name").lean();
    const name = (id: string) => lists.find((list) => String(list._id) === id)?.name ?? null;
    await recordCard("card.moved", card, { changes: [{ field: "list", from: name(fromListId), to: name(toListId) }] });
  });

async function recordComment(action: "card.commented" | "card.comment_deleted", cardId: string, meta: Record<string, unknown>) {
  const card = await CardModel.findById(cardId, "title board").lean();
  if (card) await recordCard(action, card, { meta });
}

export const logCommentAdded = (cardId: string, commentId: string) =>
  safely("card.commented", () => recordComment("card.commented", cardId, { comment: commentId }));

// `commentBy` is given when it was someone else's comment
export const logCommentDeleted = (cardId: string, commentBy: string | null) =>
  safely("card.comment_deleted", () => recordComment("card.comment_deleted", cardId, { ...(commentBy && { commentBy }) }));

const formatDue = (due: CardFeatureValue<"dueDate"> | null) => due && [due.date, due.time].filter(Boolean).join(" ");

async function assigneeChanges(before: string[], after: string[]): Promise<AuditChange[]> {
  const ids = [...new Set([...before, ...after])];
  const users = await (await auth.$context).adapter.findMany<{ id: string; name: string }>({
    model: "user",
    where: [{ field: "id", operator: "in", value: ids }],
  });
  const names = new Map(users.map((user) => [user.id, user.name]));
  const added = after.filter((id) => !before.includes(id));
  const removed = before.filter((id) => !after.includes(id));
  if (!added.length && !removed.length) return [];
  // Only who was added or removed, so two people with the same name can't cancel each other out
  const named = (list: string[]) => list.map((id) => names.get(id) ?? "Deleted user");
  return [{ field: "assignees", from: named(removed), to: named(added) }];
}

async function recentlyEdited(cardId: string, feature: CardFeatureKey) {
  const actorId = getAuditScope()?.actor.id ?? null;
  return AuditEventModel.exists({
    action: "card.edited",
    "target.type": "card",
    "target.id": cardId,
    "actor.id": actorId,
    "meta.part": feature,
    at: { $gte: new Date(Date.now() - EDIT_WINDOW_MS) },
  });
}

// `before` and `after` are the feature's stored values, null when the card doesn't have it
export const logCardFeature = (card: CardRef, feature: CardFeatureKey, before: unknown, after: unknown) =>
  safely(`card feature ${feature}`, async () => {
    if (NOT_LOGGED.has(feature) || sameValue(before, after)) return;
    if (feature === "dueDate") {
      type Due = CardFeatureValue<"dueDate"> | null;
      await recordCard("card.due_date_changed", card, {
        changes: [{ field: "dueDate", from: formatDue(before as Due), to: formatDue(after as Due) }],
      });
    } else if (feature === "assignees") {
      const changes = await assigneeChanges((before as string[] | null) ?? [], (after as string[] | null) ?? []);
      if (changes.length) await recordCard("card.assignees_changed", card, { changes });
    } else if (!(await recentlyEdited(String(card._id), feature))) {
      await recordCard("card.edited", card, { meta: { part: feature } });
    }
  });

type Container = { _id: unknown; name: string; board: unknown };

export const logListDeleted = (list: Container, cardsRemoved: number) =>
  safely("list.deleted", () =>
    record("list.deleted", list.board, { type: "list", id: String(list._id), label: list.name }, { meta: { cardsRemoved } }),
  );

export const logSectionDeleted = (section: Container, removed: { lists: number; cards: number }) =>
  safely("section.deleted", () =>
    record(
      "section.deleted",
      section.board,
      { type: "section", id: String(section._id), label: section.name },
      { meta: { listsRemoved: removed.lists, cardsRemoved: removed.cards } },
    ),
  );
