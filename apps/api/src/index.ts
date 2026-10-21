import { connectDb } from "@anymatch/db";
import { buildApp } from "./app.js";
import { env } from "./core/config/env.js";
import { mongoClient } from "./core/db/client.js";

async function main() {
  await connectDb(mongoClient);

  const server = await buildApp();

  await server.listen({ port: env.API_PORT, host: env.API_HOST });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

export type { AppRouter } from "./router.js";
