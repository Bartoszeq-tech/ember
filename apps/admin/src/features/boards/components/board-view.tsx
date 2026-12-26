"use client";

import { useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArchiveIcon, CalendarDaysIcon, DownloadIcon, LogOutIcon, MoreHorizontalIcon, SettingsIcon, SquareKanbanIcon, TableIcon, TagsIcon, Trash2Icon, UsersIcon } from "lucide-react";
import { HeaderActions } from "@/components/layout/header-actions";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { boardsPath } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { hasErrorCode } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { BoardDetail } from "@/trpc/types";
import { boardRoles } from "../board-styles";
import { BoardBackground } from "./board-background";
import { DeleteBoardDialog, LeaveBoardDialog } from "./board-confirm-dialogs";
import { BoardMembersDialog } from "./board-members-dialog";
import { BoardSettingsDialog } from "./board-settings-dialog";
import { BoardArchive } from "../archive/board-archive";
import { BoardCalendar } from "../calendar/board-calendar";
import { BoardCanvas } from "../content/board-canvas";
import { CardDialog } from "../content/card-dialog";
import { FeatureSettingsDialog } from "../content/feature-settings-dialog";
import { BoardTable } from "../table/board-table";
import { BoardFilterProvider } from "../filter/board-filter";
import { FilterBar } from "../filter/filter-bar";
import { ConflictDialog } from "../live/conflict-dialog";
import { BoardViewers } from "../live/presence";
import { BoardContentProvider, useBoardContent } from "../content/board-content-provider";
import { ExportBoardDialog } from "../transfer/export-board-dialog";
import { FavoriteButton } from "./favorite-button";
import { MemberAvatars } from "./member-avatars";

// Shows whether changes by others appear on their own
function LiveStatus() {
  const { live, canEdit } = useBoardContent();
  const label = { live: "Live", connecting: "Connecting…", offline: "Offline" }[live];
  return (
    <p className="flex items-center gap-1.5 text-sm text-white/80">
      <span
        className={cn(
          "size-2 rounded-full",
          live === "live" ? "animate-pulse bg-emerald-300" : live === "offline" ? "bg-red-300" : "bg-white/50",
        )}
      />
      {label}
      {!canEdit && <span>· View only</span>}
    </p>
  );
}

type OpenDialog = "members" | "settings" | "export" | "delete" | "leave" | null;

function BoardNotFound() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SquareKanbanIcon />
        </EmptyMedia>
        <EmptyTitle>Board not found</EmptyTitle>
        <EmptyDescription>It may have been deleted, or you&apos;re not a member of it.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button nativeButton={false} render={<Link href={boardsPath} />}>
          Back to boards
        </Button>
      </EmptyContent>
    </Empty>
  );
}

function BoardHeader({ board, meId }: { board: BoardDetail; meId: string }) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const { openFeatureSettings } = useBoardContent();
  const isAdmin = board.myRole === "admin";
  const close = (open: boolean) => !open && setDialog(null);

  return (
    <header
      className={cn(
        "relative flex flex-wrap justify-between gap-x-4 gap-y-3 overflow-hidden rounded-xl px-5 py-4 text-white shadow-sm",
        board.bannerUrl ? "min-h-40 items-end sm:min-h-48" : "items-center",
      )}
    >
      <BoardBackground board={board} shade />
      <div className="relative min-w-0">
        <div className="flex items-center gap-1.5">
          <h1 className="truncate font-heading text-2xl font-semibold tracking-tight drop-shadow-sm">{board.name}</h1>
          {board.isMember && <FavoriteButton board={board} />}
        </div>
        <div className="flex flex-wrap items-center gap-x-3">
          <p className="text-sm text-white/80">
            {board.isMember ? `You're ${board.myRole === "admin" ? "an" : "a"} ${boardRoles[board.myRole].label.toLowerCase()}` : "Viewing as an app administrator"}
          </p>
          <LiveStatus />
          <BoardViewers />
        </div>
      </div>

      <div className="relative flex items-center gap-2">
        <button
          type="button"
          onClick={() => setDialog("members")}
          className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-white/60"
          aria-label="Show members"
        >
          <MemberAvatars members={board.members.slice(0, 5)} total={board.members.length} className="[&>span]:ring-white/40" />
        </button>
        <Button variant="secondary" size="sm" onClick={() => setDialog("members")}>
          <UsersIcon />
          {isAdmin ? "Share" : "Members"}
        </Button>
        <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="secondary" size="icon-sm" aria-label="Board actions" />}>
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={() => openFeatureSettings()}>
                <TagsIcon /> Labels &amp; fields
              </DropdownMenuItem>
              {isAdmin && (
                <DropdownMenuItem onClick={() => setDialog("settings")}>
                  <SettingsIcon /> Board settings
                </DropdownMenuItem>
              )}
              {isAdmin && (
                <DropdownMenuItem onClick={() => setDialog("export")}>
                  <DownloadIcon /> Export board
                </DropdownMenuItem>
              )}
              {board.isMember && (
                <DropdownMenuItem onClick={() => setDialog("leave")}>
                  <LogOutIcon /> Leave board
                </DropdownMenuItem>
              )}
              {isAdmin && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={() => setDialog("delete")}>
                    <Trash2Icon /> Delete board
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
      </div>

      <BoardMembersDialog board={board} meId={meId} open={dialog === "members"} onOpenChange={close} />
      {isAdmin && <BoardSettingsDialog board={board} open={dialog === "settings"} onOpenChange={close} />}
      {isAdmin && <ExportBoardDialog board={board} open={dialog === "export"} onOpenChange={close} />}
      {isAdmin && <DeleteBoardDialog board={board} open={dialog === "delete"} onOpenChange={close} />}
      {board.isMember && <LeaveBoardDialog board={board} meId={meId} open={dialog === "leave"} onOpenChange={close} />}
    </header>
  );
}

type ViewMode = "board" | "table" | "calendar" | "archive";

const viewModes = [
  { value: "board", label: "Board", icon: SquareKanbanIcon },
  { value: "table", label: "Table", icon: TableIcon },
  { value: "calendar", label: "Calendar", icon: CalendarDaysIcon },
  { value: "archive", label: "Archive", icon: ArchiveIcon },
] as const satisfies { value: ViewMode; label: string; icon: typeof SquareKanbanIcon }[];

const isViewMode = (value: string | null): value is ViewMode => viewModes.some((mode) => mode.value === value);

// Which view of the board is shown, mirrored in the URL (?view=calendar) so it survives a reload and can be linked
function useViewMode() {
  const requested = useSearchParams().get("view");
  const [view, setView] = useState<ViewMode>(isViewMode(requested) ? requested : "board");
  const change = useCallback((next: ViewMode) => {
    setView(next);
    const url = new URL(window.location.href);
    if (next !== "board") url.searchParams.set("view", next);
    else url.searchParams.delete("view");
    window.history.replaceState(null, "", url);
  }, []);
  return [view, change] as const;
}

export function BoardView({ boardId, meId }: { boardId: string; meId: string }) {
  const board = trpc.boards.byId.useQuery({ id: boardId }, { retry: false });
  const [view, setView] = useViewMode();

  if (board.error) {
    return hasErrorCode(board.error, "NOT_FOUND") ? <BoardNotFound /> : <ErrorAlert error={board.error} />;
  }
  if (!board.data) {
    return (
      <>
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </>
    );
  }

  return (
    <BoardContentProvider boardId={boardId} meId={meId} canEdit={board.data.myRole !== "observer"}>
      <HeaderActions>
        <SegmentedControl label="Board view" value={view} onChange={setView} options={viewModes} className="max-w-full overflow-x-auto" />
      </HeaderActions>
      <BoardFilterProvider>
        <BoardHeader board={board.data} meId={meId} />
        <FilterBar archive={view === "archive"} />
        {view === "board" ? <BoardCanvas /> : view === "table" ? <BoardTable /> : view === "calendar" ? <BoardCalendar /> : <BoardArchive />}
        <CardDialog />
        <FeatureSettingsDialog />
        <ConflictDialog />
      </BoardFilterProvider>
    </BoardContentProvider>
  );
}
