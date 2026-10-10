import { randomBytes } from "node:crypto";
import { connectDb, disconnectDb } from "@anymatch/db";
import { auth } from "../auth/index.js";
import { env } from "../config/env.js";
import { mongoClient } from "../db/client.js";

const email = env.DEFAULT_ADMIN_EMAIL;
const usernameValue = env.DEFAULT_ADMIN_USERNAME;

if (!email || !usernameValue) {
  console.warn(
    "[auth] Skipping default admin seed: DEFAULT_ADMIN_EMAIL and DEFAULT_ADMIN_USERNAME are required",
  );
  process.exit(0);
}

await connectDb(mongoClient);

try {
  const ctx = await auth.$context;
  const existingCount = await ctx.internalAdapter.countTotalUsers();

  if (existingCount === 0) {
    const password = randomBytes(18).toString("base64url");
    const hash = await ctx.password.hash(password);

    const user = await ctx.internalAdapter.createUser({
      email,
      name: usernameValue,
      emailVerified: true,
      username: usernameValue,
      displayUsername: usernameValue,
    });

    await ctx.internalAdapter.linkAccount({
      userId: user.id,
      providerId: "credential",
      accountId: user.id,
      password: hash,
    });

    console.log("========================================");
    console.log("[auth] Default admin account created");
    console.log(`  email:    ${email}`);
    console.log(`  username: ${usernameValue}`);
    console.log(`  password: ${password}`);
    console.log("========================================");
  }
} finally {
  await disconnectDb();
}
