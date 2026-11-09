"use client";

import { useRef } from "react";
import { Combobox } from "@base-ui/react/combobox";
import { CheckIcon, ChevronDownIcon, GlobeIcon, SearchIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import type { Tournament } from "@/trpc/types";
import { TournamentIcon } from "./tournament-icon";

type Option = { id: string | null; name: string; game: string | null; logoUrl?: string | null; hint?: string };

const INSTANCE_OPTION: Option = { id: null, name: "Instance-wide", game: null, hint: "All tournaments" };
const ALL_OPTION: Option = { id: null, name: "All tournaments", game: null, hint: "No tournament filter" };

type TournamentSelectProps = {
  id?: string;
  value: string | null;
  onValueChange: (tournamentId: string | null) => void;
  // Adds an "Instance-wide" option on top, selected while value is null
  instanceOption?: boolean;
  // Adds an "All tournaments" option on top, selected while value is null; for filters
  allOption?: boolean;
  exclude?: string[];
  placeholder?: string;
  onBlur?: () => void;
  invalid?: boolean;
  disabled?: boolean;
  className?: string;
};

function OptionIcon({ option, className }: { option: Option; className?: string }) {
  if (option.game === null) {
    return (
      <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-md bg-muted", className)}>
        <GlobeIcon className="size-3.5 text-muted-foreground" />
      </span>
    );
  }
  return <TournamentIcon tournament={{ game: option.game, logoUrl: option.logoUrl }} className={className} />;
}

export function TournamentSelect({
  id,
  value,
  onValueChange,
  instanceOption = false,
  allOption = false,
  exclude = [],
  placeholder = "Search tournaments…",
  onBlur,
  invalid,
  disabled,
  className,
}: TournamentSelectProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const tournaments = trpc.tournaments.list.useQuery();
  const games = trpc.games.list.useQuery();

  const gameName = (gameId: string | null) => games.data?.find((game) => game.id === gameId)?.name;
  const nullOption = instanceOption ? INSTANCE_OPTION : allOption ? ALL_OPTION : null;
  const options: Option[] = [
    ...(nullOption ? [nullOption] : []),
    ...(tournaments.data ?? [])
      .filter((tournament: Tournament) => tournament.id === value || !exclude.includes(tournament.id))
      .map((tournament: Tournament) => ({
        id: tournament.id,
        name: tournament.name,
        game: tournament.game,
        logoUrl: tournament.logoUrl,
      })),
  ];
  const selected =
    value === null ? nullOption : (options.find((option) => option.id === value) ?? null);

  return (
    <Combobox.Root<Option>
      items={options}
      value={selected}
      onValueChange={(option) => onValueChange(option?.id ?? null)}
      itemToStringLabel={(option) => option.name}
      isItemEqualToValue={(option, other) => option.id === other.id}
      openOnInputClick
      disabled={disabled || tournaments.isPending}
    >
      <div
        ref={anchorRef}
        data-invalid={invalid || undefined}
        className={cn(
          "flex h-9 w-full items-center gap-2 rounded-lg border border-input bg-transparent pr-1 pl-1.5 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:opacity-50 data-invalid:border-destructive data-invalid:ring-3 data-invalid:ring-destructive/20 dark:bg-input/30 dark:data-invalid:border-destructive/50 dark:data-invalid:ring-destructive/40",
          className,
        )}
      >
        {selected ? (
          <OptionIcon option={selected} />
        ) : (
          <SearchIcon className="mx-1 size-4 shrink-0 text-muted-foreground" />
        )}
        <Combobox.Input
          id={id}
          onBlur={onBlur}
          aria-invalid={invalid}
          placeholder={tournaments.isPending ? "Loading tournaments…" : placeholder}
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm"
        />
        <Combobox.Trigger
          aria-label="Show tournaments"
          className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted"
        >
          <ChevronDownIcon className="size-4" />
        </Combobox.Trigger>
      </div>
      <Combobox.Portal>
        <Combobox.Positioner anchor={anchorRef} sideOffset={4} align="start" className="isolate z-50">
          <Combobox.Popup className="max-h-(--available-height) w-(--anchor-width) min-w-64 origin-(--transform-origin) overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-xl shadow-black/10 duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 dark:shadow-black/50">
            <Combobox.Empty className="py-6 text-center text-sm text-muted-foreground empty:hidden">
              No tournaments found.
            </Combobox.Empty>
            <Combobox.List className="max-h-80 scroll-py-1 overflow-y-auto overscroll-contain p-1 data-empty:hidden">
              {(option: Option) => (
                <Combobox.Item
                  key={option.id ?? "none"}
                  value={option}
                  className="relative flex h-12 cursor-default items-center gap-2.5 rounded-md pr-8 pl-2 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                >
                  <OptionIcon option={option} className="size-8" />
                  <span className="grid min-w-0 leading-tight">
                    <span className="truncate font-medium">{option.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {option.hint ?? gameName(option.game)}
                    </span>
                  </span>
                  <Combobox.ItemIndicator className="absolute right-2 flex size-4 items-center justify-center">
                    <CheckIcon className="size-4 text-primary" />
                  </Combobox.ItemIndicator>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
