"use client";

import { useRef } from "react";
import { Combobox } from "@base-ui/react/combobox";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "lucide-react";
import { trpc } from "@/trpc/client";
import type { GameModule } from "@/trpc/types";
import { GameIcon } from "./game-icon";

type GameSelectProps = {
  id?: string;
  value: string | null;
  onValueChange: (gameId: string | null) => void;
  onBlur?: () => void;
  invalid?: boolean;
  disabled?: boolean;
};

// Searchable picker over the enabled game modules, filtered by typing into the field
export function GameSelect({ id, value, onValueChange, onBlur, invalid, disabled }: GameSelectProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const games = trpc.games.list.useQuery();
  const items = games.data?.filter((game) => game.enabled) ?? [];
  const selected = items.find((game) => game.id === value) ?? null;

  return (
    <Combobox.Root<GameModule>
      items={items}
      value={selected}
      onValueChange={(game) => onValueChange(game?.id ?? null)}
      itemToStringLabel={(game) => game.name}
      isItemEqualToValue={(game, other) => game.id === other.id}
      openOnInputClick
      disabled={disabled || games.isPending}
    >
      <div
        ref={anchorRef}
        data-invalid={invalid || undefined}
        className="flex h-9 w-full items-center gap-2 rounded-lg border border-input bg-transparent pr-1 pl-1.5 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:opacity-50 data-invalid:border-destructive data-invalid:ring-3 data-invalid:ring-destructive/20 dark:bg-input/30 dark:data-invalid:border-destructive/50 dark:data-invalid:ring-destructive/40"
      >
        {selected ? (
          <GameIcon game={selected} />
        ) : (
          <SearchIcon className="mx-1 size-4 shrink-0 text-muted-foreground" />
        )}
        <Combobox.Input
          id={id}
          onBlur={onBlur}
          aria-invalid={invalid}
          placeholder={games.isPending ? "Loading games…" : "Search games…"}
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm"
        />
        <Combobox.Trigger
          aria-label="Show games"
          className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted"
        >
          <ChevronDownIcon className="size-4" />
        </Combobox.Trigger>
      </div>
      <Combobox.Portal>
        <Combobox.Positioner anchor={anchorRef} sideOffset={4} align="start" className="isolate z-50">
          <Combobox.Popup className="max-h-(--available-height) w-(--anchor-width) origin-(--transform-origin) overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-xl shadow-black/10 duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 dark:shadow-black/50">
            <Combobox.Empty className="py-6 text-center text-sm text-muted-foreground empty:hidden">
              No games found.
            </Combobox.Empty>
            <Combobox.List className="max-h-64 scroll-py-1 overflow-y-auto overscroll-contain p-1 data-empty:hidden">
              {(game: GameModule) => (
                <Combobox.Item
                  key={game.id}
                  value={game}
                  className="relative flex h-9 cursor-default items-center gap-2 rounded-md pr-8 pl-1.5 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                >
                  <GameIcon game={game} />
                  <span className="truncate">{game.name}</span>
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
