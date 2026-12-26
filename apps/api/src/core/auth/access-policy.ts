import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { buildSocialProviders } from "./providers.js";
import { getAccessSettings, passwordAllowed, usableProviders } from "./settings.js";

const PASSWORD_PATHS = ["/sign-in/email", "/sign-in/username", "/request-password-reset", "/reset-password"];

/**
 * Applies the instance's access settings to better-auth, which otherwise reads its configuration once at startup.
 * `ctx.context` belongs to the current request, so changing it here affects nothing else.
 */
export const accessPolicy = () =>
  ({
    id: "access-policy",
    hooks: {
      before: [
        {
          matcher: () => true,
          handler: createAuthMiddleware(async (ctx) => {
            const settings = await getAccessSettings();
            const path = ctx.path ?? "";

            if (!passwordAllowed(settings) && PASSWORD_PATHS.some((blocked) => path === blocked || path.startsWith(`${blocked}/`))) {
              throw new APIError("FORBIDDEN", {
                code: "PASSWORD_SIGN_IN_DISABLED",
                message: "Signing in with a password is turned off",
              });
            }

            if (path === "/unlink-account") {
              const session = await getSessionFromCtx(ctx);
              const { providerId, accountId } = ctx.body as { providerId: string; accountId?: string };
              const accounts = session ? await ctx.context.internalAdapter.findAccounts(session.user.id) : [];
              const removed = accounts.find(
                (account) => account.providerId === providerId && (!accountId || account.accountId === accountId),
              );
              const usable = new Set<string>(usableProviders(settings).map((provider) => provider.id));
              if (passwordAllowed(settings)) usable.add("credential");
              if (removed && !accounts.some((account) => account !== removed && usable.has(account.providerId))) {
                throw new APIError("BAD_REQUEST", {
                  code: "LAST_SIGN_IN_METHOD",
                  message: "This is your only way to sign in. Set a password or connect another account first",
                });
              }
            }

            if (/^\/(sign-in\/social|link-social|callback\/)/.test(path)) {
              const { options } = ctx.context;
              ctx.context.socialProviders = buildSocialProviders(settings);
              ctx.context.options = {
                ...options,
                account: {
                  ...options.account,
                  accountLinking: { ...options.account?.accountLinking, disableImplicitLinking: !settings.linkByEmail },
                },
              };
            }
          }),
        },
      ],
    },
  }) satisfies BetterAuthPlugin;
