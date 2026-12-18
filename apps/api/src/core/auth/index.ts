import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { twoFactor, username } from "better-auth/plugins";
import { env } from "../config/env.js";
import { mongoClient } from "../db/client.js";
import { auditPasswordReset, auditTrail } from "./audit-trail.js";
import { sendEmail } from "../email/index.js";

export const auth = betterAuth({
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
      sendEmail({ to: user.email, template: "password-reset", props: { name: user.name, url } });
    },
    onPasswordReset: ({ user }) => auditPasswordReset(user),
  },
  user: {
    additionalFields: {
      locale: { type: "string", required: false, input: false },
      suspended: { type: "boolean", required: false, defaultValue: false, input: false },
      suspendedAt: { type: "date", required: false, input: false },
      suspendedReason: { type: "string", required: false, input: false },
      // `image` holds the resolved picture URL; these say where it comes from (see modules/me/avatar.service.ts)
      avatarSource: { type: "string", required: false, input: false },
      avatarAsset: { type: "string", required: false, input: false },
    },
  },
  session: {
    freshAge: 0,
  },
  hooks: {
    // The picture is derived from avatarSource, so it's only set through me.updateAvatar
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
    session: {
      create: {
        // Every sign-in path (password, 2FA) ends by creating a session, so this is the one gate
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
  disabledPaths: ["/sign-up/email", "/is-username-available"],
  plugins: [
    username(),
    twoFactor({
      issuer: "Ember",
      allowPasswordless: true,
    }),
    auditTrail(),
  ],
});
