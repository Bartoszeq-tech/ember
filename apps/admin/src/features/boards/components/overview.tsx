"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import type { BoardColor } from "@ember/contracts";
import {
  AlarmClockIcon,
  ArrowRightIcon,
  CalendarClockIcon,
  CircleCheckBigIcon,
  PlusIcon,
  SquareKanbanIcon,
  UserCheckIcon,
  type LucideIcon,
} from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { boardPath, boardsPath } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import type { RouterOutputs } from "@/trpc/types";
import { boardPaint } from "../board-styles";
import { dueKey, formatDue, localDay, relativeDay } from "../card-features/dates";
import { isOverdue, statusStyles, useMinute, type DueDate } from "../card-features/due-date";
import { BoardTile } from "./boards-grid";
import { CreateBoardDialog } from "./create-board-dialog";

type AssignedCard = RouterOutputs["boards"]["assignedToMe"]["cards"][number];

// Board tiles on the overview; the rest are one click away on the Boards page
const BOARD_TILES = 5;

// ---- Greeting -----------------------------------------------------------------------------------------

// The hour only exists in the browser (the server's clock may be in another time zone), so the server renders
// a neutral greeting and the browser swaps in the time of day
const subscribeNever = () => () => {};

function useGreeting() {
  return useSyncExternalStore(
    subscribeNever,
    () => {
      const hour = new Date().getHours();
      return hour < 5 ? "Good evening" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    },
    () => "Welcome back",
  );
}

function useToday() {
  return useSyncExternalStore(
    subscribeNever,
    () => new Date().toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" }),
    () => "",
  );
}

function Greeting({ name }: { name: string }) {
  const greeting = useGreeting();
  const today = useToday();
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="grid gap-1">
        <p className="h-5 text-sm text-muted-foreground">{today}</p>
        <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
          {greeting}, {name}
        </h1>
      </div>
      <CreateBoardDialog trigger={<Button />}>
        <PlusIcon /> New board
      </CreateBoardDialog>
    </div>
  );
}

// ---- Stats --------------------------------------------------------------------------------------------

type Group = "overdue" | "soon" | "week" | "later" | "none";

const groups: Record<Group, { title: string; className?: string }> = {
  overdue: { title: "Overdue", className: "text-red-700 dark:text-red-300" },
  soon: { title: "Due today or tomorrow", className: "text-amber-800 dark:text-amber-300" },
  week: { title: "This week" },
  later: { title: "Later" },
  none: { title: "No due date" },
};

function groupOf(due: DueDate | null): Group {
  if (!due) return "none";
  if (isOverdue(due)) return "overdue";
  if (due.date <= localDay(1)) return "soon";
  if (due.date <= localDay(7)) return "week";
  return "later";
}

function Stat({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  hint: string;
  tone?: "danger" | "warning";
}) {
  return (
    <Card
      size="sm"
      className={cn(
        tone === "danger" && "bg-red-500/5 ring-red-500/25",
        tone === "warning" && "bg-amber-500/5 ring-amber-500/25",
      )}
    >
      <CardContent className="flex items-start gap-3">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground",
            tone === "danger" && "bg-red-500/15 text-red-600 dark:text-red-300",
            tone === "warning" && "bg-amber-500/15 text-amber-700 dark:text-amber-300",
          )}
        >
          <Icon className="size-4.5" />
        </span>
        <span className="grid min-w-0 gap-0.5">
          <span className="text-xs font-medium text-muted-foreground">{label}</span>
          <span className="font-heading text-2xl leading-none font-semibold tabular-nums">{value}</span>
          <span className="truncate text-xs text-muted-foreground">{hint}</span>
        </span>
      </CardContent>
    </Card>
  );
}

// ---- Assigned cards -----------------------------------------------------------------------------------

function AssignedRow({ card }: { card: AssignedCard }) {
  const group = groupOf(card.due);
  const status = group === "overdue" ? statusStyles.overdue : group === "soon" ? statusStyles.soon : null;
  return (
    <li>
      <Link
        href={`${boardPath(card.board.id)}?card=${card.id}`}
        className="group/row flex items-center gap-3 rounded-lg px-2 py-2 outline-none transition-colors hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span aria-hidden className={cn("h-8 w-1 shrink-0 rounded-full", boardPaint(card.board.color).swatch.className)} style={boardPaint(card.board.color).swatch.style} />
        <span className="grid min-w-0 flex-1 gap-0.5 leading-tight">
          <span className="truncate text-sm font-medium">{card.title}</span>
          <span className="truncate text-xs text-muted-foreground">
            {card.board.name}
            {card.list && ` · ${card.list}`}
          </span>
        </span>
        {card.due && (
          <span
            title={relativeDay(card.due.date)}
            className={cn("shrink-0 rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums", status?.className || "text-muted-foreground")}
          >
            {formatDue(card.due)}
          </span>
        )}
      </Link>
    </li>
  );
}

function AssignedCards({ cards, more }: { cards: AssignedCard[]; more: boolean }) {
  const minute = useMinute();
  const grouped = useMemo(() => {
    const byGroup = new Map<Group, AssignedCard[]>();
    // Soonest first; cards without a date keep the server's order (most recently changed first)
    const sorted = [...cards].sort((a, b) => (a.due ? dueKey(a.due) : "9999").localeCompare(b.due ? dueKey(b.due) : "9999"));
    for (const card of sorted) {
      const group = groupOf(card.due);
      byGroup.set(group, [...(byGroup.get(group) ?? []), card]);
    }
    return (Object.keys(groups) as Group[]).flatMap((group) => (byGroup.has(group) ? [[group, byGroup.get(group)!] as const] : []));
    // `minute` regroups cards as their due times pass
  }, [cards, minute]);

  if (cards.length === 0) {
    return (
      <Empty className="py-8">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CircleCheckBigIcon />
          </EmptyMedia>
          <EmptyTitle>Nothing assigned to you</EmptyTitle>
          <EmptyDescription>Open cards you&apos;re assigned to on any board show up here, soonest due first.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="grid gap-4">
      {grouped.map(([group, items]) => (
        <section key={group} className="grid gap-1" aria-label={groups[group].title}>
          <h3 className={cn("flex items-center gap-2 px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase", groups[group].className)}>
            {groups[group].title}
            <span className="font-normal tabular-nums">{items.length}</span>
          </h3>
          <ul className="grid">
            {items.map((card) => (
              <AssignedRow key={card.id} card={card} />
            ))}
          </ul>
        </section>
      ))}
      {more && <p className="px-2 text-xs text-muted-foreground">Showing your 100 most recently changed cards.</p>}
    </div>
  );
}

// ---- Page ---------------------------------------------------------------------------------------------

export function Overview({ firstName }: { firstName: string }) {
  const boards = trpc.boards.list.useQuery();
  const assigned = trpc.boards.assignedToMe.useQuery();

  const minute = useMinute();
  const counts = useMemo(() => {
    const cards = assigned.data?.cards ?? [];
    const overdue = cards.filter((card) => groupOf(card.due) === "overdue").length;
    const thisWeek = cards.filter((card) => ["soon", "week"].includes(groupOf(card.due))).length;
    return { total: cards.length, overdue, thisWeek };
  }, [assigned.data, minute]);

  const loading = assigned.isPending ? <Skeleton className="h-6 w-8" /> : null;

  return (
    <div className="grid gap-6">
      <Greeting name={firstName} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          icon={UserCheckIcon}
          label="Assigned to you"
          value={loading ?? `${counts.total}${assigned.data?.more ? "+" : ""}`}
          hint="Open cards across your boards"
        />
        <Stat
          icon={AlarmClockIcon}
          label="Overdue"
          value={loading ?? counts.overdue}
          hint={counts.overdue ? "Past their due date" : "You're all caught up"}
          tone={counts.overdue ? "danger" : undefined}
        />
        <Stat
          icon={CalendarClockIcon}
          label="Due this week"
          value={loading ?? counts.thisWeek}
          hint="In the next 7 days"
          tone={counts.thisWeek ? "warning" : undefined}
        />
        <Stat
          icon={SquareKanbanIcon}
          label="Boards"
          value={boards.isPending ? <Skeleton className="h-6 w-8" /> : (boards.data?.length ?? 0)}
          hint="You're a member of"
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Your boards</CardTitle>
            <CardDescription>Favorites first, then most recently changed</CardDescription>
            <CardAction>
              <Button variant="ghost" size="sm" nativeButton={false} render={<Link href={boardsPath} />}>
                All boards <ArrowRightIcon />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            {boards.error && <ErrorAlert error={boards.error} />}
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {boards.isPending
                ? Array.from({ length: 3 }, (_, index) => (
                    <li key={index}>
                      <Skeleton className="h-32 rounded-xl" />
                    </li>
                  ))
                : [...(boards.data ?? [])].sort((a, b) => Number(b.favorite) - Number(a.favorite)).slice(0, BOARD_TILES).map((board) => (
                    <li key={board.id}>
                      <BoardTile board={board} />
                    </li>
                  ))}
              {!boards.isPending && (
                <li>
                  <CreateBoardDialog
                    trigger={
                      <button
                        type="button"
                        className="flex h-32 w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed text-sm font-medium text-muted-foreground outline-none transition hover:border-primary/50 hover:bg-primary/5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                      />
                    }
                  >
                    <PlusIcon className="size-5" />
                    {boards.data?.length ? "New board" : "Create your first board"}
                  </CreateBoardDialog>
                </li>
              )}
            </ul>
            {boards.data && boards.data.length > BOARD_TILES && (
              <Link href={boardsPath} className="mt-3 inline-block text-sm text-muted-foreground hover:text-foreground">
                and {boards.data.length - BOARD_TILES} more
              </Link>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Assigned to you</CardTitle>
            <CardDescription>Open cards, soonest due first</CardDescription>
          </CardHeader>
          <CardContent className="px-2 sm:px-3">
            {assigned.error && <ErrorAlert error={assigned.error} />}
            {assigned.isPending ? (
              <div className="grid gap-2 px-2">
                {Array.from({ length: 4 }, (_, index) => (
                  <Skeleton key={index} className="h-11 w-full" />
                ))}
              </div>
            ) : (
              assigned.data && <AssignedCards cards={assigned.data.cards} more={assigned.data.more} />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
