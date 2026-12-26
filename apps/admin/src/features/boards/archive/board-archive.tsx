"use client";

import { useMemo, useState } from "react";
import { ArchiveIcon, ArchiveRestoreIcon, CalendarIcon, ClockIcon, LayoutGridIcon, ListIcon, Trash2Icon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import type { ArchivedCard } from "@/trpc/types";
import { coverClasses } from "../card-features/cover";
import { CardFront, cardClassName } from "../content/board-card";
import { useBoardContent } from "../content/board-content-provider";
import { plural } from "../content/confirm-delete-dialog";
import { DeleteCardDialog } from "../content/delete-card-dialog";
import { useBoardFilter } from "../filter/board-filter";

const PAGE_SIZE = 60;

const sorts = [
  { value: "newest", label: "Recently archived" },
  { value: "oldest", label: "Oldest first" },
  { value: "title", label: "Title A–Z" },
] as const;
type Sort = (typeof sorts)[number]["value"];

type GroupBy = "date" | "list" | "none";
const groupings = [
  { value: "date", label: "Date", icon: CalendarIcon },
  { value: "list", label: "List", icon: ListIcon },
  { value: "none", label: "No groups", icon: LayoutGridIcon },
] as const satisfies { value: GroupBy; label: string; icon: typeof ListIcon }[];

type Group = { key: string; title: string; hint?: string; cards: ArchivedCard[] };

// "Today", "Last 7 days", "Last 30 days", then a group per month
function dateGroup(archivedAt: string) {
  const date = new Date(archivedAt);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysAgo = (days: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - days);
  if (date >= today) return "Today";
  if (date >= daysAgo(7)) return "Last 7 days";
  if (date >= daysAgo(30)) return "Last 30 days";
  return date.toLocaleDateString("en", { month: "long", year: "numeric" });
}

function groupCards(cards: ArchivedCard[], sort: Sort, groupBy: GroupBy): Group[] {
  // By date first, so date groups come in order whatever the cards inside them are sorted by
  const sorted = [...cards].sort((a, b) => (sort === "oldest" ? 1 : -1) * a.archivedAt.localeCompare(b.archivedAt));
  const groups = new Map<string, Group>();
  for (const card of sorted) {
    const title = groupBy === "date" ? dateGroup(card.archivedAt) : groupBy === "list" ? (card.list?.name ?? "Deleted lists") : "";
    // Lists can share a name, so they're told apart by id
    const key = groupBy === "list" ? (card.list?.id ?? "") : title;
    const group = groups.get(key) ?? { key, title, hint: groupBy === "list" ? card.list?.section : undefined, cards: [] };
    group.cards.push(card);
    groups.set(key, group);
  }
  const result = [...groups.values()];
  if (sort === "title") for (const group of result) group.cards.sort((a, b) => a.title.localeCompare(b.title));
  // Lists by name, with cards whose list is gone at the end
  if (groupBy === "list") result.sort((a, b) => Number(!a.key) - Number(!b.key) || a.title.localeCompare(b.title));
  return result;
}

// The card as it looked on the board, over a strip saying where it was and what can be done with it
function ArchivedTile({ card, onDelete }: { card: ArchivedCard; onDelete: () => void }) {
  const { canEdit, openCard, actions } = useBoardContent();
  const [restoring, setRestoring] = useState(false);
  const cover = coverClasses(card.faces.cover);

  async function restore() {
    setRestoring(true);
    await actions.restoreCard(card.id);
    setRestoring(false);
  }

  return (
    <li className={cn("flex flex-col gap-2 rounded-xl bg-muted/80 p-2 ring-1 ring-foreground/5 transition-opacity dark:bg-muted/50", restoring && "opacity-50")}>
      <button
        type="button"
        aria-label={`Open ${card.title}`}
        onClick={() => openCard(card.id)}
        className={cn(cardClassName, "cursor-pointer outline-none transition-[box-shadow] hover:ring-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50", cover.card, cover.full && "hover:ring-2")}
      >
        <CardFront card={card} />
      </button>
      <div className="mt-auto grid gap-2 px-1">
        <div className="grid gap-0.5 text-xs text-muted-foreground">
          <span className="flex min-w-0 items-center gap-1.5">
            <ListIcon className="size-3.5 shrink-0" />
            <span className={cn("truncate", !card.list && "italic")}>{card.list ? `${card.list.name} · ${card.list.section}` : "List deleted"}</span>
          </span>
          <span className="flex items-center gap-1.5" title={new Date(card.archivedAt).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}>
            <ClockIcon className="size-3.5 shrink-0" />
            Archived {formatRelative(new Date(card.archivedAt))}
          </span>
        </div>
        {canEdit && (
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="flex-1" disabled={restoring} onClick={() => void restore()}>
              <ArchiveRestoreIcon /> Restore
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Delete ${card.title}`}
              title="Delete permanently"
              disabled={restoring}
              className="text-muted-foreground hover:text-destructive"
              onClick={onDelete}
            >
              <Trash2Icon />
            </Button>
          </div>
        )}
      </div>
    </li>
  );
}

// The board's archived cards, narrowed by the same search and filters as its other views
export function BoardArchive() {
  const { boardId } = useBoardContent();
  const { matches } = useBoardFilter();
  const archived = trpc.boards.archivedCards.useQuery({ id: boardId });
  const [sort, setSort] = useState<Sort>("newest");
  const [groupBy, setGroupBy] = useState<GroupBy>("date");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [deleting, setDeleting] = useState<ArchivedCard | null>(null);

  const groups = useMemo(() => {
    const cards = (archived.data ?? []).filter((card) => matches(card, { list: card.list?.name ?? "", section: card.list?.section ?? "" }));
    return groupCards(cards, sort, groupBy);
  }, [archived.data, matches, sort, groupBy]);
  const total = groups.reduce((sum, group) => sum + group.cards.length, 0);

  // Only the first `limit` cards are drawn, counted across the groups
  const shown: Group[] = [];
  let left = limit;
  for (const group of groups) {
    if (left <= 0) break;
    shown.push({ ...group, cards: group.cards.slice(0, left) });
    left -= group.cards.length;
  }

  if (archived.error) return <ErrorAlert error={archived.error} />;
  if (!archived.data) return <Skeleton className="h-72 rounded-xl" />;
  if (total === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ArchiveIcon />
          </EmptyMedia>
          <EmptyTitle>{archived.data.length ? "No archived cards match" : "Nothing archived"}</EmptyTitle>
          <EmptyDescription>
            {archived.data.length ? "Try another search, or clear the filter." : "Cards you archive are kept here, with everything on them, until you bring them back."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-sm text-muted-foreground tabular-nums">{plural(total, "archived card")}</p>
        <SegmentedControl label="Group by" size="sm" value={groupBy} onChange={setGroupBy} options={groupings.slice()} />
        <Select items={sorts} value={sort} onValueChange={(next) => next && setSort(next as Sort)}>
          <SelectTrigger size="sm" aria-label="Sort by">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sorts.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {shown.map((group) => (
        <section key={group.key} className="grid gap-2.5" aria-label={group.title || "Archived cards"}>
          {group.title && (
            <h2 className="flex items-baseline gap-2 text-sm font-semibold">
              {group.title}
              {group.hint && <span className="text-xs font-normal text-muted-foreground">{group.hint}</span>}
              <span className="text-xs font-normal text-muted-foreground tabular-nums">{groups.find((entry) => entry.key === group.key)?.cards.length}</span>
            </h2>
          )}
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-3">
            {group.cards.map((card) => (
              <ArchivedTile key={card.id} card={card} onDelete={() => setDeleting(card)} />
            ))}
          </ul>
        </section>
      ))}

      {total > limit && (
        <Button variant="outline" className="justify-self-center" onClick={() => setLimit(limit + PAGE_SIZE)}>
          Show more ({total - limit} left)
        </Button>
      )}
      <DeleteCardDialog card={deleting} onOpenChange={(open) => !open && setDeleting(null)} />
    </div>
  );
}
