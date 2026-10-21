import { randomBytes } from "node:crypto";
import { connectDb, disconnectDb, RoleAssignmentModel, RoleModel } from "@anymatch/db";
import { ALL_PERMISSIONS } from "@anymatch/contracts";
import { auth } from "../core/auth/index.js";
import { env } from "../core/config/env.js";
import { mongoClient } from "../core/db/client.js";

const email = env.DEFAULT_ADMIN_EMAIL;
const usernameValue = env.DEFAULT_ADMIN_USERNAME;

const adminRoleDefinition = {
  name: "Administrator",
  description: "Full access to everything",
  color: "red" as const,
  permissions: [ALL_PERMISSIONS],
  system: true,
};

if (!email || !usernameValue) {
  console.warn(
    "[auth] Skipping default admin seed: DEFAULT_ADMIN_EMAIL and DEFAULT_ADMIN_USERNAME are required",
  );
  process.exit(0);
}

await connectDb(mongoClient);

try {
  // Roles used to have a unique `key`; drop its index so roles without one don't collide on null
  const indexes = await RoleModel.collection.indexes();
  if (indexes.some((index) => index.name === "key_1")) {
    await RoleModel.collection.dropIndex("key_1");
    await RoleModel.collection.updateMany({}, { $unset: { key: "" } });
  }

  // Administrator is the only built-in role, so `system` identifies it
  const adminRole = await RoleModel.findOneAndUpdate(
    { system: true },
    { $set: adminRoleDefinition },
    { upsert: true, new: true },
  );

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

    await RoleAssignmentModel.create({ userId: user.id, role: adminRole._id, tournament: null });

    console.log("========================================");
    console.log("[auth] Default admin account created");
    console.log(`  email:    ${email}`);
    console.log(`  username: ${usernameValue}`);
    console.log(`  password: ${password}`);
    console.log(`  role:     ${adminRoleDefinition.name}`);
    console.log("========================================");
  }
} finally {
  await disconnectDb();
}
