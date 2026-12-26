import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { fromNodeHeaders } from "better-auth/node";
import { z } from "zod";
import { BOARD_ARCHIVE_CONTENT_TYPE, BOARD_ARCHIVE_EXTENSION, MAX_BOARD_IMPORT_BYTES, objectId } from "@ember/contracts";
import { runInAuditScope, userActor } from "../../../core/audit/index.js";
import { auth } from "../../../core/auth/index.js";
import { env } from "../../../core/config/env.js";
import { DomainError } from "../../../core/errors.js";
import { identifyRequest } from "../../../core/request-log.js";
import { describeRequest } from "../../../core/trpc/context.js";
import { assertBoardRole } from "../boards.access.js";
import { InvalidArchiveError } from "./archive.js";
import { exportBoard, importBoard } from "./transfer.service.js";

// Files, not JSON, so these live beside tRPC: GET downloads a board, POST takes a file as the raw request body
export const TRANSFER_PREFIX = "/transfer/boards";

const STATUS: Record<DomainError["kind"], number> = {
  not_found: 404,
  conflict: 409,
  invalid: 400,
  unauthorized: 401,
  forbidden: 403,
};

const allowedOrigins = new Set(
  [env.CORS_ORIGIN, env.BETTER_AUTH_URL].flatMap((url) => (url ? [new URL(url).origin] : [])),
);

const flag = z.enum(["0", "1"]).default("1").transform((value) => value === "1");
const exportParams = z.object({ id: objectId });
const exportQuery = z.object({ images: flag });
const importQuery = z.object({ members: flag });

const fail = (reply: FastifyReply, status: number, code: string, error: string) =>
  reply.status(status).send({ error, code });

// Letters, digits and a few separators, so the name is safe in a header and on every file system
function fileName(name: string) {
  const safe = name.normalize("NFKD").replace(/[^\w .-]+/g, "").trim().replace(/\s+/g, "-").slice(0, 80);
  return `${safe || "board"}${BOARD_ARCHIVE_EXTENSION}`;
}

async function signedIn(request: FastifyRequest) {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
  identifyRequest(request, session?.user);
  return session;
}

function handleError(reply: FastifyReply, error: unknown) {
  if (error instanceof InvalidArchiveError) {
    return fail(reply, 400, "INVALID_ARCHIVE", error.message);
  }
  if (error instanceof DomainError) {
    return fail(reply, STATUS[error.kind], error.kind.toUpperCase(), error.message);
  }
  throw error;
}

export async function registerBoardTransferRoutes(server: FastifyInstance) {
  await server.register(async (scope) => {
    scope.addContentTypeParser(
      [BOARD_ARCHIVE_CONTENT_TYPE, "application/octet-stream"],
      { parseAs: "buffer", bodyLimit: MAX_BOARD_IMPORT_BYTES },
      (_request, body, done) => done(null, body),
    );

    scope.get(`${TRANSFER_PREFIX}/:id`, async (request, reply) => {
      const params = exportParams.safeParse(request.params);
      const query = exportQuery.safeParse(request.query);
      if (!params.success || !query.success) {
        return fail(reply, 400, "BAD_REQUEST", "Invalid board or options");
      }
      const session = await signedIn(request);
      if (!session) {
        return fail(reply, 401, "UNAUTHORIZED", "Not signed in");
      }

      return runInAuditScope({ actor: userActor(session.user), request: describeRequest(request), log: request.log }, async () => {
        try {
          // The file lists members' emails, which only admins otherwise see
          await assertBoardRole(session.user.id, params.data.id, "admin");
          const { name, file } = await exportBoard(params.data.id, { images: query.data.images });
          return reply
            .header("content-type", BOARD_ARCHIVE_CONTENT_TYPE)
            .header("content-length", file.length)
            .header("content-disposition", `attachment; filename="${fileName(name)}"`)
            .header("cache-control", "no-store")
            .send(file);
        } catch (error) {
          return handleError(reply, error);
        }
      });
    });

    const sessions = new WeakMap<FastifyRequest, NonNullable<Awaited<ReturnType<typeof signedIn>>>>();

    scope.post(TRANSFER_PREFIX, {
      // Checked before the body is read, so nobody can make the server buffer a large file without signing in
      onRequest: async (request, reply) => {
        const origin = request.headers.origin;
        if (origin && !allowedOrigins.has(origin)) {
          return fail(reply, 403, "FORBIDDEN", "Cross-origin imports are not allowed");
        }
        const session = await signedIn(request);
        if (!session) {
          return fail(reply, 401, "UNAUTHORIZED", "Not signed in");
        }
        sessions.set(request, session);
      },
    }, async (request, reply) => {
      const session = sessions.get(request)!;
      const query = importQuery.safeParse(request.query);
      if (!query.success) {
        return fail(reply, 400, "BAD_REQUEST", "Invalid import options");
      }
      if (!Buffer.isBuffer(request.body)) {
        return fail(reply, 415, "UNSUPPORTED_MEDIA_TYPE", `Send the ${BOARD_ARCHIVE_EXTENSION} file as the request body`);
      }

      const file = request.body;
      return runInAuditScope({ actor: userActor(session.user), request: describeRequest(request), log: request.log }, async () => {
        try {
          return await importBoard(file, { userId: session.user.id, restoreMembers: query.data.members });
        } catch (error) {
          return handleError(reply, error);
        }
      });
    });
  });
}
