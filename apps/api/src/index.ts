import { connectDb } from "@anymatch/db";
import { buildApp } from "./app.js";
import { authMongoClient } from "./auth/index.js";
import { config } from "./config.js";

async function main() {
  await Promise.all([connectDb(config.mongoUri), authMongoClient.connect()]);

  const server = await buildApp();
  await server.listen({ port: config.port, host: config.host });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

export type { AppRouter } from "./trpc/router.js";
