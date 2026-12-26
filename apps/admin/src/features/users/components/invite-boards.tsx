"use client";

import { useState } from "react";
import type { BoardRole, CreateInvitationInput } from "@ember/contracts";
import { SearchIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { boardPaint } from "@/features/boards/board-styles";
import { BoardRoleSelect } from "@/features/boards/components/board-role-select";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";

type InvitedBoards = CreateInvitationInput["boards"];

// Searching only helps once the list is longer than a glance
const SEARCH_FROM = 8;
const DEFAULT_ROLE: BoardRole = "member";

type InviteBoardsProps = {
  value: InvitedBoards;
  onChange: (boards: InvitedBoards) => void;
  disabled?: boolean;
  error?: string;
};

// The boards an invited person joins, each with their role on it
export function InviteBoards({ value, onChange, disabled = false, error }: InviteBoardsProps) {
  const boards = trpc.invitations.boardOptions.useQuery();
  const [query, setQuery] = useState("");

  if (boards.error) return <ErrorAlert error={boards.error} />;
  if (!boards.data) {
    return (
      <div className="grid gap-3">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-6 w-40" />
      </div>
    );
  }
  if (boards.data.length === 0) {
    return <p className="text-sm text-muted-foreground">You don&apos;t manage any boards. Board admins can add people once they&apos;ve joined.</p>;
  }

  const roles = new Map(value.map((entry) => [entry.boardId, entry.role]));
  const needle = query.trim().toLowerCase();
  const shown = boards.data.filter((board) => board.name.toLowerCase().includes(needle));

  return (
    <div className="grid gap-3">
      {boards.data.length >= SEARCH_FROM && (
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              // Enter would send the invitation
              onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
              placeholder="Search boards…"
              aria-label="Search boards"
              className="pl-8"
            />
          </div>
          <span className="text-xs text-muted-foreground tabular-nums">{value.length} selected</span>
        </div>
      )}
      <ul className="-mx-2 grid max-h-80 overflow-y-auto">
        {shown.map((board) => {
          const role = roles.get(board.id);
          const id = `invite-board-${board.id}`;
          const { swatch } = boardPaint(board.color);
          return (
            <li key={board.id} className="flex min-h-11 items-center gap-3 rounded-lg px-2 hover:bg-muted/50">
              <Checkbox
                id={id}
                checked={role !== undefined}
                disabled={disabled}
                onCheckedChange={(checked) =>
                  onChange(checked ? [...value, { boardId: board.id, role: DEFAULT_ROLE }] : value.filter((entry) => entry.boardId !== board.id))
                }
              />
              <label htmlFor={id} className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 self-stretch text-sm font-medium">
                <span aria-hidden className={cn("size-3 shrink-0 rounded-full", swatch.className)} style={swatch.style} />
                <span className="truncate">{board.name}</span>
              </label>
              {role && (
                <BoardRoleSelect
                  size="sm"
                  label={`Role on ${board.name}`}
                  value={role}
                  disabled={disabled}
                  onChange={(next) => onChange(value.map((entry) => (entry.boardId === board.id ? { ...entry, role: next } : entry)))}
                />
              )}
            </li>
          );
        })}
        {shown.length === 0 && <li className="px-2 py-3 text-sm text-muted-foreground">No boards match “{query.trim()}”.</li>}
      </ul>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
