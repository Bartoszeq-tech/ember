import type { BoardChangeKind, BoardEvent, BoardPresenceInput } from "@ember/contracts";
import { publish } from "../../core/realtime/index.js";
import type { Context } from "../../core/trpc/context.js";

export const boardChannel = (boardId: string) => `board:${boardId}`;

const send = (event: BoardEvent) => publish(boardChannel(event.boardId), event);

// Tells everyone viewing the board that something changed, so their pages refresh
export function notifyBoard(
  ctx: Pick<Context, "session" | "clientId">,
  boardId: string,
  kind: BoardChangeKind,
  cardId?: string,
) {
  send({ boardId, kind, actorId: ctx.session?.user.id ?? null, clientId: ctx.clientId, ...(cardId && { cardId }) });
}

/**
 * Who has the board open and what they're editing. Nothing is stored: tabs say where they are when it changes
 * and every now and then, and the others remember it for a while. That works the same with several API instances.
 */
export function announcePresence(
  user: { id: string; name: string; image?: string | null },
  { boardId, clientId, cardId, editing, hello }: BoardPresenceInput,
) {
  const presence = { clientId, user: { id: user.id, name: user.name, image: user.image ?? null }, cardId, editing };
  send({ boardId, kind: "presence", hello, presence });
}

export function announceLeft(boardId: string, userId: string, clientId: string) {
  send({ boardId, kind: "left", userId, clientId });
}
