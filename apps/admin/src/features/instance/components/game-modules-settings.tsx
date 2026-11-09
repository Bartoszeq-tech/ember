"use client";

import { useState } from "react";
import { LayoutPanelLeftIcon, SearchIcon, TrophyIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Badge } from "@/components/ui/badge";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { GameIcon } from "@/features/games/components/game-icon";
import { getGameAdmin } from "@/games";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { RouterOutputs } from "@/trpc/types";

type GameModule = RouterOutputs["instance"]["gameModules"][number];
type Filter = "all" | "enabled" | "disabled";

const filters: { value: Filter; label: string; matches: (game: GameModule) => boolean }[] = [
  { value: "all", label: "All", matches: () => true },
  { value: "enabled", label: "Enabled", matches: (game) => game.enabled },
  { value: "disabled", label: "Disabled", matches: (game) => !game.enabled },
];

const plural = (count: number) => `${count} ${count === 1 ? "tournament" : "tournaments"}`;

const matchesSearch = (game: GameModule, search: string) =>
  [game.name, game.id, game.developer ?? "", ...(game.tags ?? [])].some((field) =>
    field.toLowerCase().includes(search),
  );

function GameModuleTile({ game }: { game: GameModule }) {
  const utils = trpc.useUtils();
  const setEnabled = trpc.instance.setGameEnabled.useMutation({
    onSuccess: async (_, { enabled }) => {
      await Promise.all([utils.instance.gameModules.invalidate(), utils.games.list.invalidate()]);
      toast.success(`${game.name} ${enabled ? "enabled" : "disabled"}`);
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not update the game module")),
  });
  const hasPage = Boolean(getGameAdmin(game.id)?.page);

  return (
    <article
      data-disabled={!game.enabled || undefined}
      style={{ "--glow": game.banner?.from ?? "var(--primary)" } as React.CSSProperties}
      className="group relative flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground transition-colors hover:border-foreground/20"
    >
      {/* Faint wash of the game's color behind the header */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(ellipse_at_0%_0%,color-mix(in_oklch,var(--glow)_18%,transparent),transparent_70%)] transition-opacity group-data-disabled:opacity-0" />
      <div className="relative flex gap-4 p-4 pb-3">
        <GameIcon
          game={game}
          shape="notch"
          className="size-14 [--notch:0.625rem] transition-[filter,opacity] group-data-disabled:opacity-60 group-data-disabled:grayscale"
        />
        <div className="grid min-w-0 flex-1 content-center gap-0.5">
          <h3 className="truncate font-heading text-base font-semibold">{game.name}</h3>
          <p className="truncate text-xs text-muted-foreground">
            {[game.developer ?? "Built-in", `v${game.version}`].join(" · ")}
          </p>
        </div>
        <Badge variant={game.enabled ? "success" : "secondary"} className="shrink-0">
          {game.enabled ? "Enabled" : "Disabled"}
        </Badge>
      </div>
      <div className="relative flex flex-1 flex-col gap-3 px-4 pb-4">
        <p className="line-clamp-2 text-sm text-muted-foreground">{game.description}</p>
        {game.tags?.length ? (
          <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
            {game.tags.map((tag) => (
              <li key={tag}>
                <Badge variant="outline" className="text-muted-foreground">
                  {tag}
                </Badge>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="relative flex min-h-12 items-center gap-4 border-t bg-muted/30 px-4 py-2.5">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <TrophyIcon className="size-3.5" />
          {game.tournaments ? plural(game.tournaments) : "Not used yet"}
        </span>
        {hasPage && (
          <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
            <LayoutPanelLeftIcon className="size-3.5" />
            Tournament page
          </span>
        )}
        <Switch
          aria-label={`${game.name} enabled`}
          checked={game.enabled}
          disabled={setEnabled.isPending}
          onCheckedChange={(enabled) => setEnabled.mutate({ gameId: game.id, enabled })}
          className="ml-auto"
        />
      </div>
    </article>
  );
}

function GameModuleTileSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border bg-card">
      <div className="flex gap-4 p-4 pb-3">
        <Skeleton className="size-14 rounded-none clip-notch [--notch:0.625rem]" />
        <div className="grid flex-1 content-center gap-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <div className="grid gap-2 px-4 pb-4">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-3/4" />
        <div className="flex gap-1.5 pt-1">
          <Skeleton className="h-5 w-12" />
          <Skeleton className="h-5 w-16" />
        </div>
      </div>
      <div className="flex min-h-12 items-center justify-between border-t px-4 py-2.5">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-5 w-9 rounded-full" />
      </div>
    </div>
  );
}

function GameSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-input bg-card px-2.5 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30">
      <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search by name, developer or tag…"
        aria-label="Search game modules"
        className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange("")}
          className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <XIcon className="size-3.5" />
        </button>
      )}
    </div>
  );
}

function FilterTabs({
  value,
  onChange,
  games,
}: {
  value: Filter;
  onChange: (value: Filter) => void;
  games?: GameModule[];
}) {
  return (
    <div role="group" aria-label="Filter game modules" className="flex h-9 shrink-0 rounded-lg border bg-muted/50 p-0.5">
      {filters.map((filter) => (
        <button
          key={filter.value}
          type="button"
          aria-pressed={value === filter.value}
          onClick={() => onChange(filter.value)}
          className={cn(
            "flex items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
            "aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm",
          )}
        >
          {filter.label}
          {games && <span className="tabular-nums opacity-60">{games.filter(filter.matches).length}</span>}
        </button>
      ))}
    </div>
  );
}

export function GameModulesSettings() {
  const games = trpc.instance.gameModules.useQuery();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const search = query.trim().toLowerCase();
  const { matches } = filters.find((candidate) => candidate.value === filter)!;
  const results = games.data?.filter((game) => matches(game) && matchesSearch(game, search));

  return (
    <section className="grid gap-5">
      <div className="grid gap-1">
        <h2 className="font-heading text-base font-semibold">Game modules</h2>
        <p className="text-xs text-muted-foreground">
          Disabled games can&apos;t be picked for new tournaments. Existing tournaments keep working.
        </p>
      </div>
      {games.error ? (
        <ErrorAlert error={games.error} />
      ) : (
        <>
          <div className="flex flex-col gap-2 sm:flex-row">
            <GameSearch value={query} onChange={setQuery} />
            <FilterTabs value={filter} onChange={setFilter} games={games.data} />
          </div>
          {results?.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchIcon />
                </EmptyMedia>
                <EmptyTitle>No game modules found</EmptyTitle>
                <EmptyDescription>
                  {search ? <>Nothing matches &ldquo;{query.trim()}&rdquo;.</> : "No modules in this filter."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {results
                ? results.map((game) => <GameModuleTile key={game.id} game={game} />)
                : Array.from({ length: 4 }, (_, index) => <GameModuleTileSkeleton key={index} />)}
            </div>
          )}
        </>
      )}
    </section>
  );
}
