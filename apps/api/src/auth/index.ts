import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { username } from "better-auth/plugins";
import { MongoClient } from "mongodb";
import { env } from "../config/env.js";

export const authMongoClient = new MongoClient(env.MONGODB_URI);
const db = authMongoClient.db();

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.CORS_ORIGIN],
  database: mongodbAdapter(db, {
    client: authMongoClient,
    transaction: false,
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },
  socialProviders: env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET
    ? { discord: { clientId: env.DISCORD_CLIENT_ID, clientSecret: env.DISCORD_CLIENT_SECRET, disableSignUp: true } }
    : {},
  account: {
    accountLinking: {
      enabled: true,
      allowDifferentEmails: false,
    },
  },
  disabledPaths: ["/sign-up/email", "/is-username-available"],
  plugins: [username()],
});
