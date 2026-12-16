"use client";

import Link from "next/link";
import { PlusIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Skeleton } from "@/components/ui/skeleton";
import { boardPath } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import type { BoardSummary } from "@/trpc/types";
import { boardRoles } from "../board-styles";
import { BoardBackground } from "./board-background";
import { CreateBoardDialog } from "./create-board-dialog";
import { MemberAvatars } from "./member-avatars";

const tileClassName = "flex h-32 flex-col justify-between rounded-xl p-3.5 outline-none transition focus-visible:ring-3 focus-visible:ring-ring/50";

export function BoardTile({ board }: { board: BoardSummary }) {
  return (
    <Link
      href={boardPath(board.id)}
      className={cn(tileClassName, "group relative overflow-hidden text-white shadow-sm hover:shadow-md hover:brightness-105")}
    >
      <BoardBackground board={board} shade />
      <span className="relative line-clamp-2 font-heading text-lg leading-snug font-semibold drop-shadow">{board.name}</span>
      <span className="relative flex items-end justify-between gap-2">
        <MemberAvatars
          members={board.members}
          total={board.memberCount}
          avatarClassName="size-6"
          className="[&>span]:ring-white/40"
        />
        {board.role !== "member" && (
          <span className="rounded-md bg-black/20 px-1.5 py-0.5 text-[0.6875rem] font-medium">{boardRoles[board.role].label}</span>
        )}
      </span>
    </Link>
  );
}

export function BoardsGrid() {
  const boards = trpc.boards.list.useQuery();

  if (boards.error) {
    return <ErrorAlert error={boards.error} />;
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {boards.isPending
        ? Array.from({ length: 4 }, (_, index) => (
            <li key={index}>
              <Skeleton className="h-32 rounded-xl" />
            </li>
          ))
        : boards.data.map((board) => (
            <li key={board.id}>
              <BoardTile board={board} />
            </li>
          ))}
      <li>
        <CreateBoardDialog
          trigger={
            <button
              type="button"
              className={cn(
                tileClassName,
                "w-full items-center justify-center gap-1.5 border-2 border-dashed text-sm font-medium text-muted-foreground hover:border-primary/50 hover:bg-primary/5 hover:text-foreground",
              )}
            />
          }
        >
          <PlusIcon className="size-5" />
          Create new board
        </CreateBoardDialog>
      </li>
    </ul>
  );
}
