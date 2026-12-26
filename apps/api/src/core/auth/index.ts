import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { twoFactor, username } from "better-auth/plugins";
import { currentLog } from "../audit/index.js";
import { env } from "../config/env.js";
import { mongoClient } from "../db/client.js";
import { accessPolicy } from "./access-policy.js";
import { auditAccountLinked, auditPasswordReset, auditTrail } from "./audit-trail.js";
import { oauthTwoFactor } from "./oauth-two-factor.js";
import { admitOAuthUser, isOAuthCallback, welcomeOAuthUser } from "./registration.js";
import { sendEmail } from "../email/index.js";

// Providers are only used to find out who someone is, so the tokens that give access to their account aren't kept
function withoutTokens<T extends object>(account: T) {
  const tokens = ["accessToken", "refreshToken", "idToken"].filter((field) => field in account);
  return { data: { ...account, ...Object.fromEntries(tokens.map((field) => [field, null])) } };
}

const signInUrl = new URL("/auth/login", env.CORS_ORIGIN).toString();

export const auth = betterAuth({
  logger: {
    log(level, message, ...args) {
      // Other details are left out: they can hold emails
      currentLog()[level === "debug" ? "info" : level]({ err: args.find((arg) => arg instanceof Error) }, `[auth] ${message}`);
    },
  },
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.CORS_ORIGIN],
  database: mongodbAdapter(mongoClient.db(), {
    client: mongoClient,
    transaction: false,
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      // Not awaited, so the response time doesn't tell whether the account exists
      sendEmail({ to: user.email, template: "password-reset", props: { name: user.name, url } }).catch((error) => {
        currentLog().error({ err: error, userId: user.id }, "Could not send a password reset email");
      });
    },
    onPasswordReset: ({ user }) => auditPasswordReset(user),
  },
  user: {
    additionalFields: {
      locale: { type: "string", required: false, input: false },
      suspended: { type: "boolean", required: false, defaultValue: false, input: false },
      suspendedAt: { type: "date", required: false, input: false },
      suspendedReason: { type: "string", required: false, input: false },
      avatarSource: { type: "string", required: false, input: false },
      avatarAsset: { type: "string", required: false, input: false },
    },
  },
  session: {
    freshAge: 0,
  },
  account: {
    updateAccountOnSignIn: false,
    accountLinking: {
      enabled: true,
      // For connecting an account from the security page, where people are already signed in as themselves.
      // Signing in only ever links accounts with the same verified email
      allowDifferentEmails: true,
    },
  },
  onAPIError: { errorURL: signInUrl },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/update-user" && ctx.body && typeof ctx.body === "object" && "image" in ctx.body) {
        throw new APIError("BAD_REQUEST", {
          code: "IMAGE_NOT_EDITABLE",
          message: "Change your profile picture in your account settings",
        });
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user, context) => (isOAuthCallback(context) ? admitOAuthUser(user, context) : undefined),
        after: async (user, context) => {
          if (isOAuthCallback(context)) await welcomeOAuthUser(user, context);
        },
      },
    },
    account: {
      create: {
        before: async (account) => withoutTokens(account),
        after: async (account, context) => {
          if (isOAuthCallback(context)) await auditAccountLinked(account, context);
        },
      },
      update: { before: async (account) => withoutTokens(account) },
    },
    session: {
      create: {
        // Every sign-in path (password, OAuth, 2FA) ends by creating a session, so this is the one gate
        async before(session, context) {
          const user = await context?.context.internalAdapter.findUserById(session.userId);
          if (user && (user as typeof user & { suspended?: boolean }).suspended) {
            throw new APIError("FORBIDDEN", {
              code: "ACCOUNT_SUSPENDED",
              message: "This account is suspended. Contact an administrator.",
            });
          }
        },
      },
    },
  },
  disabledPaths: [
    "/sign-up/email",
    "/is-username-available",
    "/get-access-token",
    "/refresh-token",
    "/account-info",
  ],
  plugins: [
    accessPolicy(),
    username(),
    twoFactor({
      issuer: "Ember",
      allowPasswordless: true,
    }),
    oauthTwoFactor({ twoFactorPage: "/auth/two-factor" }),
    auditTrail(),
  ],
});
