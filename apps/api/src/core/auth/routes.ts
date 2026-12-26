import type { FastifyInstance } from "fastify";
import { fromNodeHeaders } from "better-auth/node";
import { runInAuditScope } from "../audit/index.js";
import { env } from "../config/env.js";
import { describeRequest } from "../trpc/context.js";
import { auth } from "./index.js";

export async function registerAuthRoutes(server: FastifyInstance) {
  server.route({
    method: ["GET", "POST"],
    url: "/api/auth/*",
    async handler(request, reply) {
      try {
        const baseURL = env.BETTER_AUTH_URL ?? `http://${request.headers.host}`;
        const url = new URL(request.url, baseURL);
        const headers = fromNodeHeaders(request.headers);

        const hasBody =
          request.body !== undefined &&
          request.body !== null &&
          request.method !== "GET" &&
          request.method !== "HEAD";

        const req = new Request(url.toString(), {
          method: request.method,
          headers,
          ...(hasBody ? { body: JSON.stringify(request.body) } : {}),
        });

        const response = await runInAuditScope({ request: describeRequest(request), log: request.log }, () => auth.handler(req));

        reply.status(response.status);
        response.headers.forEach((value, key) => {
          reply.header(key, value);
        });

        const text = response.body ? await response.text() : null;
        return reply.send(text);
      } catch (error) {
        request.log.error({ err: error }, "Authentication error");
        return reply.status(500).send({
          error: "Internal authentication error",
          code: "AUTH_FAILURE",
        });
      }
    },
  });
}
