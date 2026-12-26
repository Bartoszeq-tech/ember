"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import type { BoardEvent } from "@ember/contracts";
import { SquareKanbanIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Button } from "@/components/ui/button";
import { boardPath } from "@/config/navigation";
import { BoardNotFound } from "@/features/boards/components/board-not-found";
import { trpc } from "@/trpc/client";
import { hasErrorCode } from "@/trpc/errors";
import { ActivityFeed } from "./activity-feed";

// A burst of changes refreshes the feed once
const REFRESH_DELAY_MS = 1_000;

// Shows new events as they happen, from the board's live stream
function useLiveActivity(boardId: string) {
  const utils = trpc.useUtils();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function refresh() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void utils.activity.list.invalidate();
      void utils.boards.byId.invalidate({ id: boardId });
    }, REFRESH_DELAY_MS);
  }

  trpc.boards.events.useSubscription(
    { boardId },
    {
      onData: (event: BoardEvent) => event.kind !== "presence" && event.kind !== "left" && refresh(),
      // The board was deleted or this person lost access; the board query then shows "not found"
      onComplete: refresh,
    },
  );
}

function Feed({ boardId }: { boardId: string }) {
  useLiveActivity(boardId);
  return <ActivityFeed boardId={boardId} />;
}

export function BoardActivity({ boardId }: { boardId: string }) {
  const board = trpc.boards.byId.useQuery({ id: boardId }, { retry: false });

  if (board.error) {
    return hasErrorCode(board.error, "NOT_FOUND") ? <BoardNotFound /> : <ErrorAlert error={board.error} />;
  }
  return (
    <>
      <PageHeader
        title="Activity"
        description={`Everything that happened on ${board.data?.name ?? "this board"}.`}
        actions={
          <Button variant="outline" nativeButton={false} render={<Link href={boardPath(boardId)} />}>
            <SquareKanbanIcon /> Open board
          </Button>
        }
      />
      {board.data && <Feed boardId={boardId} />}
    </>
  );
}
