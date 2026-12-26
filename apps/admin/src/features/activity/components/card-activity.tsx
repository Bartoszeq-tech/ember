"use client";

import { useState } from "react";
import { ChevronDownIcon, HistoryIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import { fullFormat, type ActivityEvent } from "../format";
import { actionPhrases, describeCardPart } from "../labels";
import { ChangeLine } from "./activity-event";

const PAGE_SIZE = 10;

function Entry({ event }: { event: ActivityEvent }) {
  const name = event.actor.name ?? (event.actor.type === "system" ? "System" : "Someone");
  const part = describeCardPart(event.meta.part);
  const at = new Date(event.at);
  return (
    <li className="flex gap-2.5 text-sm">
      <UserAvatar user={{ name, image: event.actor.image }} className="size-6 shrink-0 rounded-md after:rounded-md" fallbackClassName="rounded-md text-[0.625rem]" />
      <div className="min-w-0 flex-1">
        <p className="wrap-anywhere">
          <span className="font-medium">{name}</span>{" "}
          <span className="text-muted-foreground">
            {actionPhrases[event.action] ?? event.action}
            {part && ` · ${part}`}
          </span>
        </p>
        {event.changes.length > 0 && (
          <ul className="text-xs">
            {event.changes.map((change) => (
              <ChangeLine key={change.field} change={change} />
            ))}
          </ul>
        )}
      </div>
      <time dateTime={event.at} title={fullFormat.format(at)} className="shrink-0 text-xs leading-5 text-muted-foreground">
        {formatRelative(at)}
      </time>
    </li>
  );
}

function History({ cardId }: { cardId: string }) {
  const query = trpc.cards.activity.useInfiniteQuery({ id: cardId, limit: PAGE_SIZE }, { getNextPageParam: (page) => page.nextCursor });
  const events = query.data?.pages.flatMap((page) => page.items) ?? [];

  if (query.error) return <ErrorAlert error={query.error} />;
  if (query.isPending) return <Skeleton className="h-6 w-2/3" />;
  if (!events.length) return <p className="text-sm text-muted-foreground">Nothing yet. Changes from now on will show up here.</p>;
  return (
    <div className="grid gap-3">
      <ul className="grid gap-3">
        {events.map((event) => (
          <Entry key={event.id} event={event} />
        ))}
      </ul>
      {query.hasNextPage && (
        <Button variant="outline" size="sm" className="justify-self-center" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
          {query.isFetchingNextPage && <Spinner />}
          Show older
        </Button>
      )}
    </div>
  );
}

// The card's history at the bottom of its window. Closed until asked for, so opening a card stays quick
export function CardActivity({ cardId }: { cardId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <section aria-label="Activity">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="flex h-8 w-full items-center gap-2 border-y bg-muted/70 px-4 text-xs font-semibold tracking-wide text-muted-foreground uppercase outline-none hover:text-foreground focus-visible:text-foreground"
        >
          <HistoryIcon className="size-4" />
          <span className="flex-1 text-left">Activity</span>
          <ChevronDownIcon className={cn("size-4 transition-transform", open && "rotate-180")} />
        </button>
      </h3>
      {open && (
        <div className="px-4 py-3">
          <History cardId={cardId} />
        </div>
      )}
    </section>
  );
}
