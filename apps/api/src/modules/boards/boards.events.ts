import type { BoardEvent, BoardEventKind } from "@ember/contracts";
import { publish } from "../../core/realtime/index.js";
import type { Context } from "../../core/trpc/context.js";

export const boardChannel = (boardId: string) => `board:${boardId}`;

// Tells everyone viewing the board that something changed, so their pages refresh
export function notifyBoard(ctx: Pick<Context, "session" | "clientId">, boardId: string, kind: BoardEventKind) {
  const event: BoardEvent = { boardId, kind, actorId: ctx.session?.user.id ?? null, clientId: ctx.clientId };
  publish(boardChannel(boardId), event);
}
