import { AsyncLocalStorage } from "node:async_hooks";
import type { FastifyBaseLogger } from "fastify";
import type { AuditActorType } from "@ember/contracts";

export type AuditActor = {
  type: AuditActorType;
  id: string | null;
  name: string | null;
  username: string | null;
};

export type AuditRequest = {
  id: string;
  ip: string | null;
  userAgent: string | null;
};

type AuditLogger = Record<"info" | "warn" | "error", (details: object, message: string) => void>;

type AuditScope = {
  actor: AuditActor;
  request: AuditRequest | null;
  log: AuditLogger | null;
  recorded: number;
  acknowledged: boolean;
};

export const SYSTEM_ACTOR: AuditActor = { type: "system", id: null, name: null, username: null };
export const ANONYMOUS_ACTOR: AuditActor = { type: "anonymous", id: null, name: null, username: null };

type UserLike = { id: string; name: string; username?: string | null; displayUsername?: string | null };

export function userActor(user: UserLike): AuditActor {
  return { type: "user", id: user.id, name: user.name, username: user.displayUsername ?? user.username ?? null };
}

const storage = new AsyncLocalStorage<AuditScope>();

export function runInAuditScope<T>(
  init: { actor?: AuditActor; request?: AuditRequest | null; log?: AuditLogger | null },
  fn: () => T,
): T {
  return storage.run(
    {
      actor: init.actor ?? ANONYMOUS_ACTOR,
      request: init.request ?? null,
      log: init.log ?? null,
      recorded: 0,
      acknowledged: false,
    },
    fn,
  );
}

export function getAuditScope() {
  return storage.getStore();
}

// The current request's logger, for code that isn't handed one; the console outside of requests
export function currentLog(): AuditLogger {
  return storage.getStore()?.log ?? console;
}

export function auditNoop() {
  const scope = storage.getStore();
  if (scope) {
    scope.acknowledged = true;
  }
}
