"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { HistoryIcon, SearchXIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import { groupActivity } from "../format";
import {
  ActivityLookupsContext,
  type ActivityLookups,
} from "./activity-entities";
import { ActivityRunRow } from "./activity-event";
import { ActivityFilters, useActivityFilters } from "./activity-filters";

const PAGE_SIZE = 50;

function FeedSkeleton() {
  return (
    <Card className="gap-0 py-0">
      <div className="border-b bg-muted/30 px-5 py-3">
        <Skeleton className="h-3 w-20" />
      </div>
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="flex items-center gap-3 px-5 py-3">
          <Skeleton className="size-8 rounded-lg" />
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </Card>
  );
}

// Loads the next page as the end of the list scrolls into view
function useLoadMoreOnScroll(enabled: boolean, loadMore: () => void) {
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = sentinel.current;
    if (!element || !enabled) return;
    const observer = new IntersectionObserver(
      (entries) => entries[0]?.isIntersecting && loadMore(),
      {
        rootMargin: "400px",
      },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [enabled, loadMore]);
  return sentinel;
}

type ActivityFeedProps = {
  tournamentId?: string;
  userId?: string;
  // The signed-in user's own activity, which needs no activity.view
  mine?: boolean;
  emptyDescription?: string;
};

export function ActivityFeed(props: ActivityFeedProps) {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <Feed {...props} />
    </Suspense>
  );
}

function Feed({ tournamentId, userId, mine, emptyDescription }: ActivityFeedProps) {
  const filters = useActivityFilters();
  const { search, actions, sinceDays } = filters.values;
  const scope = tournamentId ? "tournament" : userId || mine ? "user" : "instance";
  const procedure = mine ? trpc.activity.mine : trpc.activity.list;

  const query = procedure.useInfiniteQuery(
    {
      tournamentId:
        tournamentId ??
        (scope === "instance"
          ? (filters.values.tournamentId ?? undefined)
          : undefined),
      userId,
      actions: actions.length ? actions : undefined,
      search: search || undefined,
      sinceDays: sinceDays ?? undefined,
      limit: PAGE_SIZE,
    },
    {
      getNextPageParam: (page) => page.nextCursor,
      placeholderData: (previous) => previous,
    },
  );

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;
  const canLoadMore = !!hasNextPage && !isFetchingNextPage;
  const sentinel = useLoadMoreOnScroll(canLoadMore, fetchNextPage);

  const pages = query.data?.pages;
  const events = pages?.flatMap((page) => page.items) ?? [];
  const lookups = useMemo<ActivityLookups>(
    () => ({
      roles: Object.assign({}, ...(pages ?? []).map((page) => page.roles)),
      tournaments: Object.assign(
        {},
        ...(pages ?? []).map((page) => page.tournaments),
      ),
    }),
    [pages],
  );
  const days = groupActivity(events);
  const showTournament = !tournamentId;
  const refreshing = query.isPlaceholderData;

  return (
    <div className="grid gap-3">
      <ActivityFilters filters={filters} scope={scope} />

      {query.error ? (
        <ErrorAlert error={query.error} />
      ) : query.isPending ? (
        <FeedSkeleton />
      ) : events.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              {filters.active ? <SearchXIcon /> : <HistoryIcon />}
            </EmptyMedia>
            <EmptyTitle>
              {filters.active ? "No matching activity" : "No activity yet"}
            </EmptyTitle>
            <EmptyDescription>
              {filters.active
                ? "Try a different search or a wider time range."
                : (emptyDescription ??
                  "Changes will show up here as they happen.")}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ActivityLookupsContext.Provider value={lookups}>
          <div
            className={cn(
              "grid gap-4 transition-opacity",
              refreshing && "opacity-60",
            )}
            aria-busy={refreshing}
          >
            {days.map((day) => {
              const count = day.runs.reduce(
                (total, run) => total + run.events.length,
                0,
              );
              return (
                <Card
                  key={day.label}
                  role="region"
                  aria-label={day.label}
                  className="gap-0 py-0"
                >
                  <header className="flex items-center justify-between gap-3 border-b bg-muted/30 px-5 py-2.5">
                    <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      {day.label}
                    </h3>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {count} {count === 1 ? "event" : "events"}
                    </span>
                  </header>
                  <ul className="isolate py-1.5">
                    {day.runs.map((run) => (
                      <ActivityRunRow
                        key={run.key}
                        run={run}
                        showTournament={showTournament}
                      />
                    ))}
                  </ul>
                </Card>
              );
            })}
          </div>
        </ActivityLookupsContext.Provider>
      )}

      <div ref={sentinel} />
      {hasNextPage && (
        <Button
          variant="outline"
          className="justify-self-center"
          disabled={isFetchingNextPage}
          onClick={() => fetchNextPage()}
        >
          {isFetchingNextPage && <Spinner />}
          Load older activity
        </Button>
      )}
      {!hasNextPage && events.length > PAGE_SIZE && (
        <p className="text-center text-xs text-muted-foreground">
          That&apos;s everything
          {filters.active ? " matching these filters" : ""}.
        </p>
      )}
    </div>
  );
}
