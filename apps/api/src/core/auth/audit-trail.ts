import type { Account, BetterAuthPlugin, GenericEndpointContext } from "better-auth";
import { createAuthMiddleware, getOAuthState } from "better-auth/api";
import { audit, targets, userActor } from "../audit/index.js";
import { callbackProvider } from "./registration.js";

type HookContext = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];
type SessionUser = { id: string; name: string; username?: string | null; displayUsername?: string | null };

const SESSION_REVOKE_PATHS = new Set(["/revoke-session", "/revoke-sessions", "/revoke-other-sessions"]);

function signInMethod(ctx: HookContext) {
  const path = ctx.path;
  if (path.startsWith("/callback/")) return callbackProvider(ctx);
  if (path.startsWith("/two-factor/")) return "two-factor";
  return path.slice("/sign-in/".length);
}

function statusOf(returned: unknown) {
  const status = (returned as { statusCode?: unknown } | null)?.statusCode;
  return typeof status === "number" ? status : null;
}

function failureReason(ctx: HookContext): string | null {
  const returned = ctx.context.returned as { body?: { code?: string }; headers?: Headers } | undefined;
  const status = statusOf(returned);
  if (status !== null && status >= 400) {
    return returned?.body?.code ?? String(status);
  }
  // OAuth failures are redirects back to the sign-in page
  const location = returned?.headers?.get?.("location");
  if (location && ctx.path.startsWith("/callback/")) {
    return new URL(location, "http://localhost").searchParams.get("error");
  }
  return null;
}

async function findUserByIdentifier(ctx: HookContext, identifier: string) {
  if (identifier.includes("@")) {
    return (await ctx.context.internalAdapter.findUserByEmail(identifier))?.user ?? null;
  }
  return ctx.context.adapter.findOne<SessionUser>({ model: "user", where: [{ field: "username", value: identifier }] });
}

async function recordAuthEvent(ctx: HookContext) {
  const path = ctx.path;
  const session = ctx.context.session as { user: SessionUser } | null | undefined;
  const newSession = ctx.context.newSession as { user: SessionUser } | null;
  const reason = failureReason(ctx);

  // Connecting an account while signed in uses the same callback; auditAccountLinked records those
  if (path.startsWith("/callback/") && (await getOAuthState())?.link) {
    return;
  }

  const isSignIn = path.startsWith("/sign-in/") || path.startsWith("/callback/") || path.startsWith("/two-factor/verify-");
  if (isSignIn) {
    const method = signInMethod(ctx);
    if (reason) {
      const body = ctx.body as { email?: unknown; username?: unknown } | undefined;
      const raw = body?.email ?? body?.username;
      const identifier = typeof raw === "string" ? raw.trim().toLowerCase().slice(0, 200) : null;
      const user = identifier ? await findUserByIdentifier(ctx, identifier) : null;
      await audit("auth.sign_in_failed", {
        target: user ? targets.user(user) : undefined,
        meta: { method, reason, ...(identifier && { identifier }) },
      });
      return;
    }
    if (!newSession) {
      return;
    }
    const actor = userActor(newSession.user);
    if (session && path.startsWith("/two-factor/verify-")) {
      await audit("auth.two_factor_enabled", { actor, target: targets.user(newSession.user) });
      return;
    }
    await audit("auth.sign_in", { actor, target: targets.user(newSession.user), meta: { method } });
    return;
  }

  if (reason || !session) {
    return;
  }
  const actor = userActor(session.user);
  const target = targets.user(session.user);

  if (path === "/change-password") {
    await audit("auth.password_changed", { actor, target });
  } else if (path === "/two-factor/disable") {
    await audit("auth.two_factor_disabled", { actor, target });
  } else if (SESSION_REVOKE_PATHS.has(path)) {
    await audit("auth.sessions_revoked", { actor, target, meta: { scope: path.slice(1) } });
  } else if (path === "/unlink-account") {
    await audit("auth.account_unlinked", { actor, target, meta: { method: (ctx.body as { providerId: string }).providerId } });
  }
}

export const auditTrail = () =>
  ({
    id: "audit-trail",
    hooks: {
      after: [
        {
          matcher: () => true,
          handler: createAuthMiddleware(async (ctx) => {
            try {
              await recordAuthEvent(ctx);
            } catch (error) {
              ctx.context.logger.error("[audit] Failed to record auth event", error);
            }
          }),
        },
      ],
    },
  }) satisfies BetterAuthPlugin;

export async function auditAccountLinked(account: Account, context: GenericEndpointContext) {
  const user = await context.context.internalAdapter.findUserById(account.userId);
  if (user) {
    await audit("auth.account_linked", {
      actor: userActor(user),
      target: targets.user(user),
      meta: { method: account.providerId },
    });
  }
}

export async function auditPasswordReset(user: SessionUser) {
  await audit("auth.password_reset", { actor: userActor(user), target: targets.user(user) });
}
