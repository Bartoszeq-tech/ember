import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { username } from "better-auth/plugins";
import { MongoClient } from "mongodb";
import { config } from "../config.js";

export const authMongoClient = new MongoClient(config.mongoUri);
const db = authMongoClient.db();

export const auth = betterAuth({
  baseURL: config.betterAuthUrl,
  trustedOrigins: [config.corsOrigin],
  database: mongodbAdapter(db, {
    client: authMongoClient,
    transaction: false,
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },
  socialProviders: {
    discord: {
      clientId: config.discordClientId,
      clientSecret: config.discordClientSecret,
      disableSignUp: true,
    },
  },
  account: {
    accountLinking: {
      enabled: true,
      allowDifferentEmails: false,
    },
  },
  disabledPaths: ["/sign-up/email", "/is-username-available"],
  plugins: [username()],
});
