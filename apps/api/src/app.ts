import { randomUUID } from "node:crypto";
import Fastify from "fastify";
import cors from "@fastify/cors";
import { CLIENT_ID_HEADER } from "@ember/contracts";
import { fastifyTRPCPlugin, type FastifyTRPCPluginOptions } from "@trpc/server/adapters/fastify";
import { registerAuthRoutes } from "./core/auth/routes.js";
import { env } from "./core/config/env.js";
import { DomainError } from "./core/errors.js";
import { pathOf, RequestLog } from "./core/request-log.js";
import { registerStorageRoutes } from "./core/storage/index.js";
import { createContext } from "./core/trpc/context.js";
import { setRealtimeLogger } from "./core/realtime/index.js";
import { registerUploadRoutes } from "./core/uploads/index.js";
import { registerBoardTransferRoutes } from "./modules/boards/transfer/transfer.routes.js";
import { appRouter, type AppRouter } from "./router.js";

export async function buildApp() {
  const server = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      serializers: {
        req: (req) => ({ method: req.method, path: pathOf(req.url ?? "") }),
      },
      transport: env.NODE_ENV === "development"
        ? { target: "pino-pretty", options: { colorize: true } }
        : undefined,
    },
    logController: new RequestLog(),
    routerOptions: {
      maxParamLength: 5000,
    },
    genReqId: () => randomUUID(),
    trustProxy: env.TRUST_PROXY,
  });

  setRealtimeLogger(server.log);

  server.addHook("onRequest", async (req, reply) => {
    reply.header("x-request-id", req.id);
  });

  await server.register(cors, {
    origin: env.CORS_ORIGIN,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", CLIENT_ID_HEADER],
  });

  await registerAuthRoutes(server);
  await registerStorageRoutes(server);
  await registerUploadRoutes(server);
  await registerBoardTransferRoutes(server);

  await server.register(fastifyTRPCPlugin, {
    prefix: "/trpc",
    trpcOptions: {
      router: appRouter,
      createContext,
      onError({ error, path, type, req }) {
        if (error.code === "INTERNAL_SERVER_ERROR") {
          req.log.error({ err: error.cause ?? error, path, type }, "tRPC procedure failed");
          return;
        }
        // Signed-out visitors and streams cut off by a restart are everyday events
        const level = error.code === "UNAUTHORIZED" || error.code === "SERVICE_UNAVAILABLE" ? "debug" : "info";
        // Other messages, like validation errors, can repeat what the person typed
        const reason = error.cause instanceof DomainError ? error.cause.message : undefined;
        req.log[level]({ path, type, code: error.code, reason }, "tRPC procedure rejected");
      },
    } satisfies FastifyTRPCPluginOptions<AppRouter>["trpcOptions"],
  });

  server.get("/health", async () => ({
    ok: true,
    uptime: process.uptime(),
  }));

  return server;
}
