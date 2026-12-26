import type { FastifyInstance } from "fastify";
import { connectDb } from "@ember/db";
import { buildApp } from "./app.js";
import { env } from "./core/config/env.js";
import { release } from "./core/config/version.js";
import { mongoClient } from "./core/db/client.js";
import { signalShutdown } from "./core/lifecycle.js";
import { closeRealtime } from "./core/realtime/index.js";
import { startAssetSweeper } from "./core/uploads/index.js";
import { startReminders } from "./modules/reminders/reminders.scheduler.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;

let server: FastifyInstance | undefined;
let shuttingDown = false;

async function shutdown(signal: string) {
  if (shuttingDown) {
    console.error(`Received ${signal} again, forcing exit`);
    process.exit(1);
  }
  shuttingDown = true;

  const log = server?.log ?? console;
  log.info(`Received ${signal}, shutting down`);

  const forceExit = setTimeout(() => {
    log.error(`Shutdown exceeded ${SHUTDOWN_TIMEOUT_MS}ms, forcing exit`);
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExit.unref();

  try {
    signalShutdown();
    await server?.close();
    await closeRealtime();
    await mongoClient.close();
    log.info("Shutdown complete");
    process.exit(0);
  } catch (err) {
    log.error(err, "Shutdown failed");
    process.exit(1);
  }
}

async function main() {
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));

  // Only records the crash; Node still exits as it would without this
  process.on("uncaughtExceptionMonitor", (err, origin) => {
    if (server) server.log.fatal({ err, origin }, "API crashed");
  });

  await connectDb(mongoClient);

  server = await buildApp();

  await server.listen({ port: env.API_PORT, host: env.API_HOST });

  server.log.info(
    {
      version: release.version,
      commit: release.commit,
      environment: env.NODE_ENV,
      storage: env.STORAGE_DRIVER,
      email: env.EMAIL_TRANSPORT,
      realtime: env.REDIS_URL ? "redis" : "in-process",
    },
    "API started",
  );

  startAssetSweeper(server.log);
  startReminders(server.log);
}

main().catch(async (err) => {
  console.error(err);
  await mongoClient.close().catch(() => { });
  process.exit(1);
});

export type { AppRouter } from "./router.js";
