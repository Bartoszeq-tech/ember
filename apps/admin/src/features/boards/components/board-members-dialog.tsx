"use client";

import { useEffect, useMemo, useState } from "react";
import { BOARD_ROLES, type BoardRole } from "@ember/contracts";
import { keepPreviousData } from "@tanstack/react-query";
import { EyeIcon, MoreHorizontalIcon, SearchIcon, ShieldIcon, UserIcon, UserMinusIcon, UserPlusIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { ErrorAlert } from "@/components/shared/error-alert";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { BoardDetail, BoardMemberDetail } from "@/trpc/types";
import { boardRoles } from "../board-styles";

const SEARCH_DEBOUNCE_MS = 250;

// Most access first, the order roles are listed and members are sorted in
const ROLES_BY_ACCESS = [...BOARD_ROLES].reverse();
const roleItems = ROLES_BY_ACCESS.map((role) => ({ value: role, label: boardRoles[role].label }));
const roleIcons: Record<BoardRole, typeof ShieldIcon> = { admin: ShieldIcon, member: UserIcon, observer: EyeIcon };

const joinedFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });

function RoleSelect({
  value,
  onChange,
  disabled,
  label,
  title,
  size = "default",
}: {
  value: BoardRole;
  onChange: (role: BoardRole) => void;
  disabled?: boolean;
  label: string;
  // Explains why the select is disabled, when it is
  title?: string;
  // "default" matches the height of inputs next to it; "sm" fits inside member rows
  size?: "sm" | "default";
}) {
  return (
    <Select items={roleItems} value={value} onValueChange={(next) => next && onChange(next as BoardRole)} disabled={disabled}>
      <SelectTrigger size={size} className="w-32 shrink-0" aria-label={label} title={title}>
        <SelectValue />
      </SelectTrigger>
      {/* Opens below the trigger, wider than it, so each role's description fits on its own line */}
      <SelectContent alignItemWithTrigger={false} align="end" className="w-72">
        {roleItems.map((item) => {
          const Icon = roleIcons[item.value];
          return (
            <SelectItem key={item.value} value={item.value} className="h-auto items-start py-2">
              <span className="flex gap-2.5 whitespace-normal">
                <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span className="grid gap-0.5">
                  <span className="font-medium">{item.label}</span>
                  <span className="text-xs text-muted-foreground">{boardRoles[item.value].description}</span>
                </span>
              </span>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}

function RoleLabel({ role }: { role: BoardRole }) {
  const Icon = roleIcons[role];
  return (
    <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
      <Icon className="size-3.5" />
      {boardRoles[role].label}
    </span>
  );
}

function Person({
  person,
  you,
  detail,
}: {
  person: { name: string; username: string | null; image: string | null };
  you?: boolean;
  detail?: string;
}) {
  const secondLine = [person.username && `@${person.username}`, detail].filter(Boolean).join(" · ");
  return (
    <>
      <UserAvatar user={person} className="size-9" />
      <span className="grid min-w-0 flex-1 gap-0.5 leading-tight">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-sm font-medium">{person.name}</span>
          {you && <Badge variant="secondary">You</Badge>}
        </span>
        {secondLine && <span className="truncate text-xs text-muted-foreground">{secondLine}</span>}
      </span>
    </>
  );
}

function SectionHeading({ children, count }: { children: React.ReactNode; count?: number }) {
  return (
    <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
      {children}
      {count !== undefined && <span className="font-normal tabular-nums">{count}</span>}
    </h3>
  );
}

function useInvalidateBoard(boardId: string) {
  const utils = trpc.useUtils();
  return () => Promise.all([utils.boards.byId.invalidate({ id: boardId }), utils.boards.list.invalidate(), utils.boards.memberCandidates.invalidate()]);
}

type MemberRowProps = {
  board: BoardDetail;
  member: BoardMemberDetail;
  isMe: boolean;
  // The board's only admin can't be demoted or removed; the server refuses it too
  onlyAdmin: boolean;
};

function MemberRow({ board, member, isMe, onlyAdmin }: MemberRowProps) {
  const invalidate = useInvalidateBoard(board.id);
  const canManage = board.myRole === "admin";

  const updateMember = trpc.boards.updateMember.useMutation({
    onSuccess: async (_, { role }) => {
      await invalidate();
      toast.success(`${member.name} is now ${role === "admin" ? "an" : "a"} ${boardRoles[role].label.toLowerCase()}`);
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not change the role")),
  });
  const removeMember = trpc.boards.removeMember.useMutation({
    onSuccess: async () => {
      await invalidate();
      toast.success(`Removed ${member.name} from the board`);
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not remove the member")),
  });
  const busy = updateMember.isPending || removeMember.isPending;

  return (
    <li className={cn("flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-muted/50", busy && "opacity-60")}>
      <Person person={member} you={isMe} detail={`Joined ${joinedFormat.format(new Date(member.addedAt))}`} />
      {busy && <Spinner className="size-3.5 text-muted-foreground" />}
      {canManage ? (
        <>
          <RoleSelect
            size="sm"
            label={`Role of ${member.name}`}
            value={member.role}
            disabled={busy || onlyAdmin}
            title={onlyAdmin ? "A board needs at least one admin. Make someone else an admin first." : undefined}
            onChange={(role) => updateMember.mutate({ boardId: board.id, userId: member.id, role })}
          />
          {/* Your own way out is "Leave board" in the board's menu, which also takes you off the page */}
          {isMe ? (
            <span className="size-7 shrink-0" />
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${member.name}`} disabled={busy} />}
              >
                <MoreHorizontalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  variant="destructive"
                  disabled={onlyAdmin}
                  onClick={() => removeMember.mutate({ boardId: board.id, userId: member.id })}
                >
                  <UserMinusIcon /> Remove from board
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </>
      ) : (
        <RoleLabel role={member.role} />
      )}
    </li>
  );
}

function AddMembers({ board }: { board: BoardDetail }) {
  const invalidate = useInvalidateBoard(board.id);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [role, setRole] = useState<BoardRole>("member");
  const searching = query.trim() !== "";

  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(query.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [query]);

  const candidates = trpc.boards.memberCandidates.useQuery(
    { boardId: board.id, query: debounced },
    { enabled: debounced !== "", placeholderData: keepPreviousData },
  );
  const addMember = trpc.boards.addMember.useMutation({
    onSuccess: async (_, { role: added, userId }) => {
      const person = candidates.data?.find((candidate) => candidate.id === userId);
      await invalidate();
      toast.success(`Added ${person?.name ?? "them"} as ${added === "admin" ? "an" : "a"} ${boardRoles[added].label.toLowerCase()}`);
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not add the member")),
  });

  const roleName = boardRoles[role].label.toLowerCase();

  return (
    <section className="grid gap-2" aria-label="Add people">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && query) {
                // Clears the search instead of closing the dialog
                event.stopPropagation();
                setQuery("");
              }
            }}
            placeholder="Add people by name or username…"
            aria-label="Search people to add"
            className="h-9 pr-8 pl-8"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 flex size-5 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <XIcon className="size-3.5" />
            </button>
          )}
        </div>
        <RoleSelect label="Role for people you add" value={role} onChange={setRole} />
      </div>

      {searching && (
        <div className="overflow-hidden rounded-xl border bg-muted/30">
          {candidates.error ? (
            <div className="p-2">
              <ErrorAlert error={candidates.error} />
            </div>
          ) : !candidates.data || debounced === "" ? (
            <div className="flex justify-center py-5">
              <Spinner className="text-muted-foreground" />
            </div>
          ) : candidates.data.length === 0 ? (
            <p className="px-3 py-5 text-center text-sm text-muted-foreground">
              No one matches “{debounced}”, or they&apos;re already on the board.
            </p>
          ) : (
            <ul className={cn("grid max-h-56 overflow-y-auto p-1", candidates.isFetching && "opacity-70")}>
              {candidates.data.map((person) => {
                const adding = addMember.isPending && addMember.variables?.userId === person.id;
                return (
                  <li key={person.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-background">
                    <Person person={person} />
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={addMember.isPending}
                      onClick={() => addMember.mutate({ boardId: board.id, userId: person.id, role })}
                    >
                      {adding ? <Spinner /> : <UserPlusIcon />}
                      Add as {roleName}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

type BoardMembersDialogProps = {
  board: BoardDetail;
  meId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function BoardMembersDialog({ board, meId, open, onOpenChange }: BoardMembersDialogProps) {
  const canManage = board.myRole === "admin";
  const adminCount = board.members.filter((member) => member.role === "admin").length;

  // You first, then by role from most access to least, then by name
  const members = useMemo(
    () =>
      [...board.members].sort(
        (a, b) =>
          Number(b.id === meId) - Number(a.id === meId) ||
          ROLES_BY_ACCESS.indexOf(a.role) - ROLES_BY_ACCESS.indexOf(b.role) ||
          a.name.localeCompare(b.name),
      ),
    [board.members, meId],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Members</DialogTitle>
          <DialogDescription>
            {canManage
              ? "Add people to this board and choose what they can do."
              : "People who can open this board. Ask a board admin to add someone."}
          </DialogDescription>
        </DialogHeader>

        {canManage && open && <AddMembers board={board} />}

        <section className="grid gap-1.5" aria-label="Members of this board">
          <SectionHeading count={members.length}>On this board</SectionHeading>
          <ul className="-mx-2 grid max-h-80 overflow-y-auto">
            {members.map((member) => (
              <MemberRow
                key={member.id}
                board={board}
                member={member}
                isMe={member.id === meId}
                onlyAdmin={member.role === "admin" && adminCount === 1}
              />
            ))}
          </ul>
        </section>
      </DialogContent>
    </Dialog>
  );
}
