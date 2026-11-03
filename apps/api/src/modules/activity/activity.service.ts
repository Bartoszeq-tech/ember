import { AUDIT_ACTIONS, objectIdPattern, type AuditAction } from "@anymatch/contracts";
import { AuditEventModel, RoleModel, TournamentModel, type AuditEvent } from "@anymatch/db";
import { auth } from "../../core/auth/index.js";

export type ActivityFilter = {
  tournamentId?: string;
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
  const meta = (event.meta ?? {}) as { role?: Ref; tournament?: Ref; roles?: { role?: Ref; tournament?: Ref }[] };
  const refs: Ref[] = [event.target ?? {}, meta.role ?? {}, meta.tournament ?? {}];
  for (const entry of Array.isArray(meta.roles) ? meta.roles : []) {
    refs.push(entry.role ?? {}, entry.tournament ?? {});
  }
  const ids = (type: string) => refs.flatMap((ref) => (ref.type === type && typeof ref.id === "string" ? [ref.id] : []));
  return {
    roles: ids("role"),
    tournaments: [...ids("tournament"), ...(event.tournament ? [String(event.tournament)] : [])],
  };
}

async function loadLookups(events: StoredEvent[]) {
  const refs = events.map(collectRefs);
  const roleIds = [...new Set(refs.flatMap((ref) => ref.roles))].filter((id) => objectIdPattern.test(id));
  const tournamentIds = [...new Set(refs.flatMap((ref) => ref.tournaments))].filter((id) => objectIdPattern.test(id));
  const [roles, tournaments] = await Promise.all([
    roleIds.length ? RoleModel.find({ _id: { $in: roleIds } }, "name color").lean() : [],
    tournamentIds.length ? TournamentModel.find({ _id: { $in: tournamentIds } }, "name game").lean() : [],
  ]);
  return {
    roles: Object.fromEntries(roles.map((role) => [String(role._id), { name: role.name, color: role.color }])),
    tournaments: Object.fromEntries(
      tournaments.map((tournament) => [String(tournament._id), { name: tournament.name, game: tournament.game }]),
    ),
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

function toActivityDto(
  event: StoredEvent,
  tournaments: Record<string, { name: string }>,
  profiles: Map<string, UserProfile>,
) {
  const profile = (id: string | null | undefined) => (id ? profiles.get(id) : undefined);
  const action = event.action as AuditAction;
  const tournamentId = event.tournament ? String(event.tournament) : null;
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
    tournament: tournamentId ? { id: tournamentId, name: tournaments[tournamentId]?.name ?? null } : null,
    changes: (event.changes ?? []).map((change) => ({ field: change.field, from: change.from as unknown, to: change.to as unknown })),
    meta: (event.meta ?? {}) as Record<string, unknown>,
    request: event.request
      ? { id: event.request.id ?? null, ip: event.request.ip ?? null, userAgent: event.request.userAgent ?? null }
      : null,
  };
}

export type ActivityEvent = ReturnType<typeof toActivityDto>;

export async function listActivity({
  tournamentId,
  userId,
  actions,
  includeEmails = false,
  search,
  since,
  cursor,
  limit,
}: ActivityFilter) {
  const query: Record<string, unknown> = {};
  const and: Record<string, unknown>[] = [];
  if (tournamentId) {
    query.tournament = tournamentId;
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
        { "meta.identifier": pattern },
        { "request.ip": pattern },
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
    items: page.map((event) => toActivityDto(event, lookups.tournaments, profiles)),
    roles: lookups.roles,
    tournaments: lookups.tournaments,
    nextCursor: events.length > limit ? String(page.at(-1)!._id) : null,
  };
}
