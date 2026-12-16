"use client";

import { useMemo, useRef, useState } from "react";
import type { CardFeatureKey } from "@ember/contracts";
import { PlusIcon, SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { cardFeatureUIs } from "../card-features/registry";
import type { CardFeatureUI } from "../card-features/types";

const uiOf = (key: CardFeatureKey) => cardFeatureUIs[key] as unknown as CardFeatureUI<CardFeatureKey>;

// Matches every word typed against a feature's label, description and keywords
function matches(key: CardFeatureKey, query: string) {
  const { label, description, keywords = [] } = uiOf(key);
  const haystack = [label, description, ...keywords].join(" ").toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

/**
 * The "Add" button of the card window: a searchable menu of the features the card doesn't have yet.
 * Type to filter, arrow keys to move, Enter to add.
 */
export function FeaturePicker({ available, onPick }: { available: CardFeatureKey[]; onPick: (key: CardFeatureKey) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => available.filter((key) => matches(key, query)), [available, query]);
  const listId = "card-feature-picker-list";

  function pick(key: CardFeatureKey) {
    setOpen(false);
    onPick(key);
  }

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setQuery("");
      setActive(0);
    }
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (results.length) setActive((current) => (current + (event.key === "ArrowDown" ? 1 : results.length - 1)) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const key = results[active];
      if (key) pick(key);
    }
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        render={<Button variant="outline" size="sm" className="justify-self-start" disabled={available.length === 0} title={available.length ? undefined : "Everything is already on this card"} />}
      >
        <PlusIcon /> Add
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-0" initialFocus={inputRef}>
        <div className="flex items-center gap-2 border-b px-3">
          <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search what to add…"
            aria-label="Search what to add"
            role="combobox"
            aria-expanded
            aria-controls={listId}
            aria-activedescendant={results[active] ? `${listId}-${results[active]}` : undefined}
            className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
        <ul id={listId} role="listbox" aria-label="Things to add" className="grid max-h-72 overflow-y-auto p-1">
          {results.map((key, index) => {
            const { label, description, icon: Icon } = uiOf(key);
            return (
              <li
                key={key}
                id={`${listId}-${key}`}
                role="option"
                aria-selected={index === active}
                onMouseMove={() => setActive(index)}
                onClick={() => pick(key)}
                className={cn("flex cursor-pointer items-center gap-3 rounded-sm px-2 py-1.5", index === active && "bg-accent text-accent-foreground")}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-background text-muted-foreground">
                  <Icon className="size-4" />
                </span>
                <span className="grid min-w-0">
                  <span className="text-sm font-medium">{label}</span>
                  <span className="truncate text-xs text-muted-foreground">{description}</span>
                </span>
              </li>
            );
          })}
          {results.length === 0 && <li className="px-2 py-6 text-center text-sm text-muted-foreground">Nothing matches “{query}”.</li>}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
