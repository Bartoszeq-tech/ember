import Fastify from "fastify";
import cors from "@fastify/cors";
import { fastifyTRPCPlugin } from "@trpc/server/adapters/fastify";
import { registerAuthRoutes } from "./core/auth/routes.js";
import { env } from "./core/config/env.js";
import { createContext } from "./core/trpc/context.js";
import { appRouter } from "./router.js";

export async function buildApp() {
  const server = Fastify({
    logger: {
      transport: env.NODE_ENV === "development"
        ? { target: "pino-pretty", options: { colorize: true } }
        : undefined,
    },
    routerOptions: {
      maxParamLength: 5000,
    },
  });

  await server.register(cors, {
    origin: env.CORS_ORIGIN,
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

  server.get("/health", async () => ({
    ok: true,
    uptime: process.uptime(),
  }));

  return server;
}
