"use client";

import { Select } from "@base-ui/react/select";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type IconSelectItem<T extends string> = {
  value: T;
  label: string;
  // Rendered in a size-6 slot, matching game module icons
  icon: React.ReactNode;
};

type IconSelectProps<T extends string> = {
  id?: string;
  items: IconSelectItem<T>[];
  value: T | null;
  onValueChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
};

function ItemLabel({ item }: { item: IconSelectItem<string> }) {
  return (
    <>
      <span className="flex size-6 shrink-0 items-center justify-center">{item.icon}</span>
      <span className="truncate">{item.label}</span>
    </>
  );
}

// Short, unsearchable option lists styled like the game module picker
export function IconSelect<T extends string>({ id, items, value, onValueChange, disabled, className }: IconSelectProps<T>) {
  const selected = items.find((item) => item.value === value) ?? null;

  return (
    <Select.Root
      items={items}
      value={value}
      onValueChange={(next) => next !== null && onValueChange(next as T)}
      disabled={disabled}
    >
      <Select.Trigger
        id={id}
        className={cn(
          "flex h-9 w-full items-center gap-2 rounded-lg border border-input bg-transparent pr-1 pl-1.5 text-sm outline-none transition-colors select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30",
          className,
        )}
      >
        <Select.Value className="flex min-w-0 flex-1 items-center gap-2 text-left">
          {() => (selected ? <ItemLabel item={selected} /> : null)}
        </Select.Value>
        <Select.Icon className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground">
          <ChevronDownIcon className="size-4" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner sideOffset={4} align="start" alignItemWithTrigger={false} className="isolate z-50">
          <Select.Popup className="max-h-(--available-height) w-(--anchor-width) origin-(--transform-origin) overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-xl shadow-black/10 duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 dark:shadow-black/50">
            <Select.List className="max-h-64 scroll-py-1 overflow-y-auto overscroll-contain p-1">
              {items.map((item) => (
                <Select.Item
                  key={item.value}
                  value={item.value}
                  className="relative flex h-9 cursor-default items-center gap-2 rounded-md pr-8 pl-1.5 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                >
                  <Select.ItemText className="flex min-w-0 items-center gap-2">
                    <ItemLabel item={item} />
                  </Select.ItemText>
                  <Select.ItemIndicator className="absolute right-2 flex size-4 items-center justify-center">
                    <CheckIcon className="size-4 text-primary" />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
