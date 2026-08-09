import Fastify from "fastify";
import cors from "@fastify/cors";
import { fastifyTRPCPlugin } from "@trpc/server/adapters/fastify";
import { connectDb } from "@anymatch/db";
import { authMongoClient } from "./auth.js";
import { registerAuthRoutes } from "./auth-routes.js";
import { createContext } from "./context.js";
import { appRouter } from "./router.js";

const port = Number(process.env.API_PORT ?? 4000);
const host = process.env.API_HOST ?? "0.0.0.0";
const mongoUri = process.env.MONGODB_URI ?? "mongodb://localhost:27017/anymatch";
const corsOrigin = process.env.CORS_ORIGIN ?? "http://localhost:3000";

async function main() {
  await Promise.all([connectDb(mongoUri), authMongoClient.connect()]);

  const server = Fastify({
    logger: true,
    routerOptions: {
      maxParamLength: 5000,
    },
  });

  await server.register(cors, {
    origin: corsOrigin,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  });

  await registerAuthRoutes(server);

  await server.register(fastifyTRPCPlugin, {
    prefix: "/trpc",
    trpcOptions: {
      router: appRouter,
      createContext,
    },
  });

  server.get("/health", async () => ({ ok: true }));

  await server.listen({ port, host });
  console.log(`API listening on http://${host}:${port}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

export type { AppRouter } from "./router.js";
