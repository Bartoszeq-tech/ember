import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { username } from "better-auth/plugins";
import { env } from "../config/env.js";
import { mongoClient } from "../db/client.js";
import { sendPasswordResetEmail } from "./email.js";
import { syncProviderAvatar } from "./provider-avatar.js";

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
    // Not awaited so response timing doesn't reveal whether the email exists
    sendResetPassword: async ({ user, url }) => {
      sendPasswordResetEmail({ to: user.email, url }).catch((error) => {
        console.error("[auth] Failed to send password reset email", error);
      });
    },
  },
  socialProviders: {
    discord: { clientId: env.DISCORD_CLIENT_ID, clientSecret: env.DISCORD_CLIENT_SECRET, disableSignUp: true },
    twitch: { clientId: env.TWITCH_CLIENT_ID, clientSecret: env.TWITCH_CLIENT_SECRET, disableSignUp: true },
  },
  account: {
    accountLinking: {
      enabled: true,
      allowDifferentEmails: false,
    },
  },
  disabledPaths: ["/sign-up/email", "/is-username-available"],
  hooks: {
    after: syncProviderAvatar,
  },
  plugins: [username()],
});
