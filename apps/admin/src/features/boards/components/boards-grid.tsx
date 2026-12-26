"use client";

import Link from "next/link";
import { PlusIcon, StarIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Skeleton } from "@/components/ui/skeleton";
import { boardPath } from "@/config/navigation";
import { usePermission } from "@/features/access/hooks/use-permissions";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import type { BoardSummary, OtherBoardSummary } from "@/trpc/types";
import { boardRoles } from "../board-styles";
import { BoardBackground } from "./board-background";
import { FavoriteButton } from "./favorite-button";
import { CreateBoardDialog } from "./create-board-dialog";
import { MemberAvatars } from "./member-avatars";

const tileClassName = "flex h-32 flex-col justify-between rounded-xl p-3.5 outline-none transition focus-visible:ring-3 focus-visible:ring-ring/50";

const gridClassName = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

// Boards the user isn't a member of have no role or star
export function BoardTile({ board }: { board: BoardSummary | OtherBoardSummary }) {
  const own = "role" in board ? board : null;
  return (
    // The star sits beside the link, not in it: a button inside a link isn't valid
    <div className="group/tile relative">
      <Link
        href={boardPath(board.id)}
        className={cn(tileClassName, "group relative overflow-hidden text-white shadow-sm hover:shadow-md hover:brightness-105")}
      >
        <BoardBackground board={board} shade />
        <span className="relative line-clamp-2 pr-7 font-heading text-lg leading-snug font-semibold drop-shadow">{board.name}</span>
        <span className="relative flex items-end justify-between gap-2">
          <MemberAvatars
            members={board.members}
            total={board.memberCount}
            avatarClassName="size-6"
            className="[&>span]:ring-white/40"
          />
          {own && own.role !== "member" && (
            <span className="rounded-md bg-black/20 px-1.5 py-0.5 text-[0.6875rem] font-medium">{boardRoles[own.role].label}</span>
          )}
        </span>
      </Link>
      {own && (
        <FavoriteButton
          board={own}
          className={cn(
            "absolute top-2.5 right-2.5",
            !own.favorite && "opacity-0 group-hover/tile:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100",
          )}
        />
      )}
    </div>
  );
}

// Everyone else's boards, for people who may open all of them ("boards.manage")
function OtherBoards() {
  const { allowed } = usePermission("boards.manage");
  const boards = trpc.boards.others.useQuery(undefined, { enabled: allowed });

  if (!allowed) return null;
  if (boards.error) return <ErrorAlert error={boards.error} />;
  if (!boards.data?.length) return null;
  return (
    <section className="grid gap-3" aria-labelledby="all-other-boards">
      <div className="grid gap-0.5">
        <h2 id="all-other-boards" className="text-sm font-semibold">
          All other boards
        </h2>
        <p className="text-sm text-muted-foreground">You&apos;re not a member of these, but your role lets you open and manage them.</p>
      </div>
      <ul className={gridClassName}>
        {boards.data.map((board) => (
          <li key={board.id}>
            <BoardTile board={board} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function BoardsGrid() {
  const boards = trpc.boards.list.useQuery();

  if (boards.error) {
    return <ErrorAlert error={boards.error} />;
  }

  const favorites = boards.data?.filter((board) => board.favorite) ?? [];

  return (
    <div className="grid gap-6">
      {favorites.length > 0 && (
        <section className="grid gap-3" aria-labelledby="favorite-boards">
          <h2 id="favorite-boards" className="flex items-center gap-2 text-sm font-semibold">
            <StarIcon className="size-4 fill-amber-400 text-amber-400" /> Favorites
          </h2>
          <ul className={gridClassName}>
            {favorites.map((board) => (
              <li key={board.id}>
                <BoardTile board={board} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="grid gap-3" aria-label="Boards">
        {favorites.length > 0 && <h2 className="text-sm font-semibold">Your other boards</h2>}
        <ul className={gridClassName}>
          {boards.isPending
            ? Array.from({ length: 4 }, (_, index) => (
                <li key={index}>
                  <Skeleton className="h-32 rounded-xl" />
                </li>
              ))
            : boards.data.filter((board) => !board.favorite).map((board) => (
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
      </section>
      <OtherBoards />
    </div>
  );
}
