"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// `count` shows a small number after the label, e.g. how many items a tab holds
type Option<T extends string> = { value: T; label: string; icon?: LucideIcon; count?: number };

type SegmentedControlProps<T extends string> = {
  value: T;
  onChange: (value: T) => void;
  options: Option<T>[];
  label: string;
  size?: "sm" | "default";
  className?: string;
};

// A row of mutually exclusive options, like Board / Calendar. Arrow keys move between them
export function SegmentedControl<T extends string>({ value, onChange, options, label, size = "default", className }: SegmentedControlProps<T>) {
  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const index = options.findIndex((option) => option.value === value);
    const next = options[(index + (event.key === "ArrowRight" ? 1 : options.length - 1)) % options.length]!;
    onChange(next.value);
    const group = event.currentTarget as HTMLElement;
    requestAnimationFrame(() => group.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
  }

  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className={cn("inline-flex items-center gap-0.5 rounded-lg bg-muted p-0.5", className)}>
      {options.map(({ value: optionValue, label: optionLabel, icon: Icon, count }) => {
        const selected = optionValue === value;
        return (
          <button
            key={optionValue}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(optionValue)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md font-medium whitespace-nowrap text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-4 [&_svg]:shrink-0",
              size === "sm" ? "h-6 px-2 text-xs" : "h-7 px-2.5 text-sm",
              selected && "bg-background text-foreground shadow-xs",
            )}
          >
            {Icon && <Icon />}
            {optionLabel}
            {count !== undefined && <span className="text-xs font-normal text-muted-foreground tabular-nums">{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
