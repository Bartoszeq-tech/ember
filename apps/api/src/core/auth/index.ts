import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { twoFactor, username } from "better-auth/plugins";
import { env } from "../config/env.js";
import { mongoClient } from "../db/client.js";
import { oauthTwoFactor } from "./oauth-two-factor.js";
import { syncProviderAvatar } from "./provider-avatar.js";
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
  },
  socialProviders: {
    discord: { clientId: env.DISCORD_CLIENT_ID, clientSecret: env.DISCORD_CLIENT_SECRET, disableSignUp: true },
    twitch: { clientId: env.TWITCH_CLIENT_ID, clientSecret: env.TWITCH_CLIENT_SECRET, disableSignUp: true },
  },
  user: {
    additionalFields: {
      locale: { type: "string", required: false, input: false },
    },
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
  plugins: [
    username(),
    twoFactor({
      issuer: "AnyMatch",
      allowPasswordless: true,
    }),
    oauthTwoFactor({ twoFactorPage: "/auth/two-factor" }),
  ],
});
