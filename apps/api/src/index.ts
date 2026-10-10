import { connectDb } from "@anymatch/db";
import { buildApp } from "./app.js";
import { authMongoClient } from "./auth/index.js";
import { env } from "./config/env.js";

async function main() {
  await Promise.all([connectDb(env.MONGODB_URI), authMongoClient.connect()]);

  const server = await buildApp();
  await server.listen({ port: env.API_PORT, host: env.API_HOST });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

export type { AppRouter } from "./trpc/router.js";
