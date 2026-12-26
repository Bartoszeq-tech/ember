import { LogController, type FastifyReply, type FastifyRequest } from "fastify";

const SLOW_MS = 2_000;
// Sent every few seconds by every open board
const HEARTBEAT = "/trpc/boards.setPresence";

// Query strings carry invitation tokens, sign-in codes and people's input, so they never reach the logs
export const pathOf = (url: string) => url.split("?", 1)[0]!;

const isStream = (reply: FastifyReply) => String(reply.getHeader("content-type") ?? "").startsWith("text/event-stream");

function levelFor(request: FastifyRequest, reply: FastifyReply) {
  if (reply.statusCode >= 500) return "error";
  // Live streams stay open for as long as a board does
  if (isStream(reply)) return "debug";
  if (reply.elapsedTime >= SLOW_MS) return "warn";
  if (reply.statusCode >= 400) return "info";
  const routine = ["GET", "HEAD", "OPTIONS"].includes(request.method) || pathOf(request.url) === HEARTBEAT;
  return routine ? "debug" : "info";
}

/**
 * One line per request, once it's done. Changes and failures are logged at "info" and up; successful reads, health
 * checks and heartbeats only at "debug", so they don't bury the rest.
 */
export class RequestLog extends LogController {
  override incomingRequest() {}

  override requestCompleted(error: Error | null | undefined, request: FastifyRequest, reply: FastifyReply) {
    const line = {
      method: request.method,
      path: pathOf(request.url),
      status: reply.statusCode,
      durationMs: Math.round(reply.elapsedTime),
    };
    if (error) {
      request.log.error({ ...line, err: error }, "Request failed");
    } else {
      request.log[levelFor(request, reply)](line, "Request completed");
    }
  }

  // The completed line says 404 already
  override routeNotFound() {}
}

// Adds who made the request to everything logged about it from here on
export function identifyRequest(request: FastifyRequest, user: { id: string } | null | undefined) {
  if (user) {
    request.log = request.log.child({ userId: user.id });
  }
}
