"use client";

import { useEffect, useState } from "react";
import { Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CONFIRM_WINDOW_MS = 4000;

/**
 * A delete button that asks for a second click, for things that can't be brought back. The first click turns
 * it into "Click again to delete"; it turns back after a few seconds or when focus leaves it.
 */
export function ConfirmDeleteButton({ label, onConfirm, className }: { label: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timeout = setTimeout(() => setArmed(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timeout);
  }, [armed]);

  return (
    <Button
      type="button"
      variant={armed ? "destructive" : "ghost"}
      size="sm"
      className={cn(!armed && "text-muted-foreground hover:text-destructive", className)}
      onBlur={() => setArmed(false)}
      onClick={() => (armed ? onConfirm() : setArmed(true))}
    >
      <Trash2Icon />
      {armed ? "Click again to delete" : label}
    </Button>
  );
}

// The bordered list that holds a board's labels or fields in the settings dialog
export const settingsListClassName = "grid divide-y overflow-hidden rounded-xl border";
