"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Combobox } from "@base-ui/react/combobox";
import { keepPreviousData } from "@tanstack/react-query";
import { CheckIcon, ChevronsUpDownIcon, ListIcon, SearchIcon } from "lucide-react";
import { BrandLogo, BrandWordmark } from "@/components/shared/brand-logo";
import { Spinner } from "@/components/ui/spinner";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { tournamentPath } from "@/config/navigation";
import { TournamentIcon } from "@/features/tournaments/components/tournament-icon";
import { useCurrentTournament } from "@/features/tournaments/hooks/use-current-tournament";
import { trpc } from "@/trpc/client";
import type { Tournament } from "@/trpc/types";

const RESULT_LIMIT = 20;
const SEARCH_DEBOUNCE_MS = 200;

function useDebouncedValue<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timeout);
  }, [value, delay]);
  return debounced;
}

export function TournamentSwitcher() {
  const router = useRouter();
  const { isMobile } = useSidebar();
  const { id: tournamentId, tournament } = useCurrentTournament();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
  const games = trpc.games.list.useQuery();

  const results = trpc.tournaments.search.useQuery(
    { query: debouncedQuery || undefined, limit: RESULT_LIMIT },
    { enabled: open, placeholderData: keepPreviousData },
  );
  const items = results.data?.items ?? [];
  const total = results.data?.total ?? 0;
  const searching = results.isFetching || query.trim() !== debouncedQuery;

  const gameName = (gameId: string) => games.data?.find((game) => game.id === gameId)?.name;

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <Combobox.Root<Tournament>
          items={items}
          filter={null}
          value={null}
          onValueChange={(item) => {
            if (item) {
              router.push(tournamentPath(item.id));
            }
          }}
          inputValue={query}
          onInputValueChange={setQuery}
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) {
              setQuery("");
            }
          }}
          itemToStringLabel={(item) => item.name}
          isItemEqualToValue={(item, other) => item.id === other.id}
          autoHighlight
        >
          <Combobox.Trigger
            render={
              <SidebarMenuButton
                size="lg"
                className="h-10 data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground"
              />
            }
          >
            {tournamentId ? (
              <>
                <TournamentIcon
                  tournament={{ game: tournament.data?.game ?? "", logoUrl: tournament.data?.logoUrl }}
                  shape="notch"
                  className="size-8"
                />
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{tournament.data?.name ?? "Tournament"}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {(tournament.data && gameName(tournament.data.game)) ?? "Tournament"}
                  </span>
                </div>
              </>
            ) : (
              <>
                <BrandLogo className="hidden group-data-[collapsible=icon]:block" />
                <span className="flex flex-1 items-center pl-1 group-data-[collapsible=icon]:hidden">
                  <BrandWordmark className="h-7 w-auto" />
                </span>
              </>
            )}
            <ChevronsUpDownIcon className="ml-auto text-sidebar-foreground/50" />
          </Combobox.Trigger>
          <Combobox.Portal>
            <Combobox.Positioner
              side={isMobile ? "bottom" : "right"}
              align="start"
              sideOffset={4}
              className="isolate z-50"
            >
              <Combobox.Popup className="flex max-h-(--available-height) w-72 origin-(--transform-origin) flex-col overflow-hidden rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
                <div className="flex h-10 shrink-0 items-center gap-2 border-b border-border px-3">
                  <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
                  <Combobox.Input
                    placeholder="Search tournaments…"
                    className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  />
                  {searching && <Spinner className="size-3.5 text-muted-foreground" />}
                </div>
                {results.isPending ? (
                  <div className="py-6 text-center text-sm text-muted-foreground">Loading tournaments…</div>
                ) : (
                  <Combobox.Empty className="py-6 text-center text-sm text-muted-foreground empty:hidden">
                    {debouncedQuery ? "No tournaments found." : "No tournaments yet."}
                  </Combobox.Empty>
                )}
                <Combobox.List className="max-h-80 scroll-py-1 overflow-y-auto overscroll-contain p-1 data-empty:hidden">
                  {(item: Tournament) => (
                    <Combobox.Item
                      key={item.id}
                      value={item}
                      className="relative flex h-11 cursor-default items-center gap-2.5 rounded-md pr-8 pl-2 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                    >
                      <TournamentIcon tournament={item} className="size-7" />
                      <span className="grid min-w-0 leading-tight">
                        <span className="truncate font-medium">{item.name}</span>
                        <span className="truncate text-xs text-muted-foreground">{gameName(item.game)}</span>
                      </span>
                      {item.id === tournamentId && (
                        <CheckIcon className="absolute right-2 size-4 text-primary" />
                      )}
                    </Combobox.Item>
                  )}
                </Combobox.List>
                <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border p-1 pl-3">
                  <span className="truncate text-xs text-muted-foreground">
                    {total > items.length ? `${items.length} of ${total} — refine search` : ""}
                  </span>
                  <Link
                    href="/tournaments"
                    onClick={() => setOpen(false)}
                    className="flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <ListIcon className="size-3.5" />
                    All tournaments
                  </Link>
                </div>
              </Combobox.Popup>
            </Combobox.Positioner>
          </Combobox.Portal>
        </Combobox.Root>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
