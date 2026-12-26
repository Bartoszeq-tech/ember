import { AUDIT_ACTIONS, objectIdPattern, type AuditAction } from "@ember/contracts";
import { AuditEventModel, BoardMemberModel, CardCommentModel, RoleModel, type AuditEvent } from "@ember/db";
import { auth } from "../../core/auth/index.js";
import { can } from "../../core/rbac/can.js";
import { commentExcerpt } from "../boards/comment-text.js";

export type ActivityFilter = {
  // Leaves out what happened on boards this person can't open
  viewerId?: string;
  cardId?: string;
  // The board itself and everything on it
  boardId?: string;
  userId?: string;
  actions?: AuditAction[];
  includeEmails?: boolean;
  search?: string;
  since?: Date;
  cursor?: string;
  limit: number;
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const idAt = (date: Date) => Math.floor(date.getTime() / 1000).toString(16).padStart(8, "0") + "0000000000000000";

type StoredEvent = AuditEvent & { _id: unknown };

type UserProfile = { image: string | null; email: string | null };

type Ref = { type?: unknown; id?: unknown };

function collectRefs(event: StoredEvent) {
  const meta = (event.meta ?? {}) as { role?: Ref; roles?: Ref[] };
  const refs: Ref[] = [event.target ?? {}, meta.role ?? {}, ...(Array.isArray(meta.roles) ? meta.roles : [])];
  return refs.flatMap((ref) => (ref.type === "role" && typeof ref.id === "string" ? [ref.id] : []));
}

function commentId(event: StoredEvent) {
  const id = (event.meta as { comment?: unknown } | undefined)?.comment;
  return typeof id === "string" && objectIdPattern.test(id) ? id : null;
}

async function loadLookups(events: StoredEvent[]) {
  const refs = events.map(collectRefs);
  const roleIds = [...new Set(refs.flat())].filter((id) => objectIdPattern.test(id));
  const roles = roleIds.length ? await RoleModel.find({ _id: { $in: roleIds } }, "name color").lean() : [];
  // What comments say now; ones deleted since show without text
  const commentIds = events.map((event) => commentId(event)).filter((id) => id !== null);
  const comments = commentIds.length ? await CardCommentModel.find({ _id: { $in: commentIds } }, "text").lean() : [];
  return {
    comments: new Map(comments.map((comment) => [String(comment._id), commentExcerpt(comment.text)])),
    roles: Object.fromEntries(roles.map((role) => [String(role._id), { name: role.name, color: role.color }])),
  };
}

async function loadProfiles(events: StoredEvent[], includeEmails: boolean) {
  const ids = [
    ...new Set(
      events.flatMap((event) => [
        ...(event.actor.type === "user" && event.actor.id ? [event.actor.id] : []),
        ...(event.target?.type === "user" ? [event.target.id] : []),
      ]),
    ),
  ];
  if (!ids.length) {
    return new Map<string, UserProfile>();
  }
  const ctx = await auth.$context;
  const users = await ctx.adapter.findMany<{ id: string; email: string; image?: string | null }>({
    model: "user",
    where: [{ field: "id", operator: "in", value: ids }],
  });
  return new Map(users.map((user) => [user.id, { image: user.image ?? null, email: includeEmails ? user.email : null }]));
}

function toActivityDto(event: StoredEvent, profiles: Map<string, UserProfile>, comments: Map<string, string>) {
  const profile = (id: string | null | undefined) => (id ? profiles.get(id) : undefined);
  const action = event.action as AuditAction;
  return {
    id: String(event._id),
    action,
    group: AUDIT_ACTIONS[action]?.group ?? null,
    severity: AUDIT_ACTIONS[action]?.severity ?? "info",
    at: new Date(event.at).toISOString(),
    actor: {
      type: event.actor.type,
      id: event.actor.id ?? null,
      name: event.actor.name ?? null,
      username: event.actor.username ?? null,
      image: profile(event.actor.id)?.image ?? null,
      email: profile(event.actor.id)?.email ?? null,
      exists: event.actor.type !== "user" || profiles.has(event.actor.id ?? ""),
    },
    target: event.target
      ? {
        type: event.target.type,
        id: event.target.id,
        label: event.target.label ?? null,
        image: event.target.type === "user" ? (profile(event.target.id)?.image ?? null) : null,
        email: event.target.type === "user" ? (profile(event.target.id)?.email ?? null) : null,
        exists: event.target.type !== "user" || profiles.has(event.target.id),
      }
      : null,
    // The start of the comment the event is about
    comment: comments.get(commentId(event) ?? "") ?? null,
    changes: (event.changes ?? []).map((change) => ({ field: change.field, from: change.from as unknown, to: change.to as unknown })),
    meta: (event.meta ?? {}) as Record<string, unknown>,
    request: event.request
      ? { id: event.request.id ?? null, ip: event.request.ip ?? null, userAgent: event.request.userAgent ?? null }
      : null,
  };
}

export type ActivityEvent = ReturnType<typeof toActivityDto>;

// Events about cards and lists give away what's on a board, so they're limited to people who can open it
async function visibleBoards(userId: string) {
  if (await can(userId, "boards.manage")) return {};
  const boardIds = await BoardMemberModel.distinct("board", { userId });
  // null matches events that aren't about a board's content
  return { "meta.board.id": { $in: [null, ...boardIds.map(String)] } };
}

export async function listActivity({
  viewerId,
  cardId,
  boardId,
  userId,
  actions,
  includeEmails = false,
  search,
  since,
  cursor,
  limit,
}: ActivityFilter) {
  const query: Record<string, unknown> = {
    ...(viewerId && (await visibleBoards(viewerId))),
    ...(cardId && { "target.type": "card", "target.id": cardId }),
  };
  const and: Record<string, unknown>[] = [];
  if (boardId) {
    and.push({ $or: [{ "target.type": "board", "target.id": boardId }, { "meta.board.id": boardId }] });
  }
  if (userId) {
    and.push({ $or: [{ "actor.id": userId }, { "target.type": "user", "target.id": userId }] });
  }
  if (actions?.length) {
    query.action = { $in: actions };
  }
  if (search) {
    const pattern = { $regex: escapeRegex(search), $options: "i" };
    and.push({
      $or: [
        { "actor.name": pattern },
        { "actor.username": pattern },
        { "target.label": pattern },
        // Not on a board's own page: people there can't see addresses, so they mustn't be able to guess them either
        ...(boardId ? [] : [{ "meta.identifier": pattern }, { "request.ip": pattern }]),
      ],
    });
  }
  if (cursor || since) {
    query._id = { ...(cursor && { $lt: cursor }), ...(since && { $gte: idAt(since) }) };
  }
  if (and.length) {
    query.$and = and;
  }

  const events = await AuditEventModel.find(query)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .lean<StoredEvent[]>();
  const page = events.slice(0, limit);

  const [lookups, profiles] = await Promise.all([loadLookups(page), loadProfiles(page, includeEmails)]);

  return {
    items: page.map((event) => toActivityDto(event, profiles, lookups.comments)),
    roles: lookups.roles,
    nextCursor: events.length > limit ? String(page.at(-1)!._id) : null,
  };
}

// Same as for a card, below: everyone who can open the board sees this, so no addresses or devices
export async function listBoardActivity(boardId: string, filter: ActivityFilter) {
  const page = await listActivity({ ...filter, boardId, includeEmails: false });
  return { ...page, items: page.items.map((item) => ({ ...item, request: null })) };
}

// Where people were when they made a change (IP address, device) is only for the activity log
export async function listCardActivity(cardId: string, page: Pick<ActivityFilter, "cursor" | "limit">) {
  const { items, nextCursor } = await listActivity({ cardId, ...page });
  return { items: items.map((item) => ({ ...item, request: null })), nextCursor };
}
