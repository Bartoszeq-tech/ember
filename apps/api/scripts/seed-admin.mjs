import { randomBytes } from "node:crypto";
import { MongoClient } from "mongodb";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { username } from "better-auth/plugins";

const mongoUri = process.env.MONGODB_URI ?? "mongodb://localhost:27017/anymatch";
const email = process.env.DEFAULT_ADMIN_EMAIL?.trim();
const usernameValue = process.env.DEFAULT_ADMIN_USERNAME?.trim();

if (!email || !usernameValue) {
  console.warn(
    "[auth] Skipping default admin seed: DEFAULT_ADMIN_EMAIL and DEFAULT_ADMIN_USERNAME are required",
  );
  process.exit(0);
}

const client = new MongoClient(mongoUri);
await client.connect();
const db = client.db();

const auth = betterAuth({
  database: mongodbAdapter(db, { client, transaction: false }),
  emailAndPassword: { enabled: true, disableSignUp: true },
  plugins: [username()],
});

const ctx = await auth.$context;
const existingCount = await ctx.internalAdapter.countTotalUsers();

if (existingCount > 0) {
  await client.close();
  process.exit(0);
}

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

await client.close();
