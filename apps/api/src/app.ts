import Fastify from "fastify";
import cors from "@fastify/cors";
import { fastifyTRPCPlugin } from "@trpc/server/adapters/fastify";
import { registerAuthRoutes } from "./auth/routes.js";
import { config } from "./config.js";
import { createContext } from "./trpc/context.js";
import { appRouter } from "./trpc/router.js";

export async function buildApp() {
  const server = Fastify({
    logger: {
      transport: config.isDev
        ? { target: "pino-pretty", options: { colorize: true } }
        : undefined,
    },
    routerOptions: {
      maxParamLength: 5000,
    },
  });

  await server.register(cors, {
    origin: config.corsOrigin,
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

  return server;
}
