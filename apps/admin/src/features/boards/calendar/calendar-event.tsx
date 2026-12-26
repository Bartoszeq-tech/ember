"use client";

import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBoardContent } from "../content/board-content-provider";
import { formatTime } from "../card-features/due-time";
import type { DueCard } from "./use-due-cards";

const tones: Record<DueCard["status"], string> = {
  done: "border-emerald-500 bg-emerald-500/10 text-muted-foreground",
  overdue: "border-red-500 bg-red-500/10",
  soon: "border-amber-500 bg-amber-500/15",
  upcoming: "border-primary bg-primary/10",
};

const statusLabels: Record<DueCard["status"], string> = {
  done: "done",
  overdue: "overdue",
  soon: "due soon",
  upcoming: "upcoming",
};

// A card on the calendar. "compact" fits month and week cells; "full" also shows where the card lives
export function CalendarEvent({ card, variant = "compact", aside }: { card: DueCard; variant?: "compact" | "full"; aside?: React.ReactNode }) {
  const { openCard } = useBoardContent();
  return (
    <button
      type="button"
      onClick={() => openCard(card.id)}
      title={`${card.title}${card.time ? ` · ${formatTime(card.time)}` : ""} · ${card.list} · ${statusLabels[card.status]}`}
      className={cn(
        "flex w-full min-w-0 items-start gap-1.5 rounded-md border-l-[3px] text-left outline-none transition-[filter] hover:brightness-95 focus-visible:ring-3 focus-visible:ring-ring/50 dark:hover:brightness-125",
        variant === "compact" ? "px-1.5 py-0.5 text-xs" : "px-2.5 py-2 text-sm",
        tones[card.status],
      )}
    >
      {card.done && <CheckIcon className={cn("shrink-0 text-emerald-600", variant === "compact" ? "mt-0.5 size-3" : "mt-0.5 size-4")} />}
      <span className="grid min-w-0 flex-1">
        <span className={cn("font-medium", variant === "compact" ? "truncate" : "wrap-anywhere", card.done && "line-through")}>
          {card.time && <span className="mr-1 font-normal tabular-nums opacity-75">{formatTime(card.time)}</span>}
          {card.title}
        </span>
        {variant === "full" && (
          <span className="truncate text-xs text-muted-foreground">
            {card.list}
            {card.section && ` · ${card.section}`}
          </span>
        )}
      </span>
      {aside}
    </button>
  );
}
