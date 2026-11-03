import type { AuditAction, AuditTargetType } from "@anymatch/contracts";
import { AuditEventModel, inTransaction } from "@anymatch/db";
import { getAuditScope, SYSTEM_ACTOR, type AuditActor } from "./scope.js";

export type AuditTarget = { type: AuditTargetType; id: string; label?: string | null };

export type AuditChange = { field: string; from: unknown; to: unknown };

type AuditInput = {
  target?: AuditTarget;
  tournamentId?: string | null;
  changes?: AuditChange[];
  meta?: Record<string, unknown>;
  actor?: AuditActor;
};

/**
 * Records an activity log event. Inside withTransaction it commits or rolls back with the change it
 * describes, and a failure fails the whole operation. Outside one (better-auth writes, which can't
 * join a transaction) the change has already happened, so a failure is logged instead of thrown.
 */
export async function audit(action: AuditAction, input: AuditInput = {}) {
  const scope = getAuditScope();
  const event = {
    action,
    actor: input.actor ?? scope?.actor ?? SYSTEM_ACTOR,
    target: input.target ? { ...input.target, label: input.target.label ?? null } : null,
    tournament: input.tournamentId ?? null,
    changes: input.changes?.length ? input.changes : undefined,
    meta: input.meta && Object.keys(input.meta).length ? input.meta : undefined,
    request: scope?.request ?? null,
  };
  if (scope) {
    scope.recorded++;
  }

  try {
    await new AuditEventModel(event).save();
  } catch (error) {
    if (inTransaction()) {
      throw error;
    }
    if (scope?.log) {
      scope.log.error({ err: error, audit: event }, "Failed to record audit event");
    } else {
      console.error("Failed to record audit event", event, error);
    }
    return;
  }

  scope?.log?.info(
    { audit: { action, actorId: event.actor.id, target: event.target, tournamentId: event.tournament } },
    "audit event",
  );
}

const sameValue = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export function diff<T extends object>(before: T, after: Partial<T>, fields: (keyof T & string)[]): AuditChange[] {
  return fields.flatMap((field) => {
    if (!(field in after)) {
      return [];
    }
    const from = before[field] ?? null;
    const to = after[field] ?? null;
    return sameValue(from, to) ? [] : [{ field, from, to }];
  });
}

export const targets = {
  user: (user: { id: string; name?: string | null }): AuditTarget => ({ type: "user", id: user.id, label: user.name ?? null }),
  role: (role: { _id: unknown; name?: string | null }): AuditTarget => ({
    type: "role",
    id: String(role._id),
    label: role.name ?? null,
  }),
  tournament: (tournament: { _id: unknown; name?: string | null }): AuditTarget => ({
    type: "tournament",
    id: String(tournament._id),
    label: tournament.name ?? null,
  }),
  invitation: (invitation: { _id: unknown; email?: string | null }): AuditTarget => ({
    type: "invitation",
    id: String(invitation._id),
    label: invitation.email ?? null,
  }),
};
