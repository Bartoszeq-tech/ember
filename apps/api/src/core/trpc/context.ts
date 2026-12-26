import type { CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";
import type { FastifyBaseLogger, FastifyRequest } from "fastify";
import { fromNodeHeaders } from "better-auth/node";
import { CLIENT_ID_HEADER } from "@ember/contracts";
import type { AuditRequest } from "../audit/index.js";
import { auth } from "../auth/index.js";
import { identifyRequest } from "../request-log.js";

export type Context = {
  session: Awaited<ReturnType<typeof auth.api.getSession>>;
  request: AuditRequest;
  log: FastifyBaseLogger;
  // Browser tab that sent the request (see BoardEvent), or null for other callers
  clientId: string | null;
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

  identifyRequest(req, session?.user);

  const clientId = req.headers[CLIENT_ID_HEADER];
  return {
    session,
    request: describeRequest(req),
    log: req.log,
    clientId: typeof clientId === "string" && clientId.length <= 64 ? clientId : null,
  };
}
