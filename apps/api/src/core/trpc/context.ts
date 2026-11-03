import type { CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";
import type { FastifyBaseLogger, FastifyRequest } from "fastify";
import { fromNodeHeaders } from "better-auth/node";
import type { AuditRequest } from "../audit/index.js";
import { auth } from "../auth/index.js";

export type Context = {
  session: Awaited<ReturnType<typeof auth.api.getSession>>;
  request: AuditRequest;
  log: FastifyBaseLogger;
};

export function describeRequest(req: FastifyRequest): AuditRequest {
  return { id: req.id, ip: req.ip ?? null, userAgent: req.headers["user-agent"] ?? null };
}

export async function createContext({
  req,
}: CreateFastifyContextOptions): Promise<Context> {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  return { session, request: describeRequest(req), log: req.log };
}
