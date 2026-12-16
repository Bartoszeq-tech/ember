"use client";

import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type DoneToggleProps = {
  done: boolean;
  onChange?: (done: boolean) => void;
  className?: string;
};

/**
 * The round check that marks a card done. Without onChange (observers) it only shows the status.
 * Pointer and click events stay inside it, so it never starts a drag or opens the card it sits on.
 */
export function DoneToggle({ done, onChange, className }: DoneToggleProps) {
  const look = cn(
    "flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors",
    done ? "border-emerald-600 bg-emerald-600 text-white" : "border-muted-foreground/50 bg-background",
    className,
  );
  if (!onChange) {
    return done ? (
      <span className={look} role="img" aria-label="Done">
        <CheckIcon className="size-3" strokeWidth={3} />
      </span>
    ) : null;
  }
  return (
    <button
      type="button"
      aria-pressed={done}
      aria-label={done ? "Mark as not done" : "Mark as done"}
      title={done ? "Mark as not done" : "Mark as done"}
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        onChange(!done);
      }}
      className={cn(look, "outline-none hover:border-emerald-600 focus-visible:ring-3 focus-visible:ring-ring/50", !done && "hover:text-emerald-600")}
    >
      <CheckIcon className={cn("size-3", !done && "opacity-0 hover:opacity-100")} strokeWidth={3} />
    </button>
  );
}
