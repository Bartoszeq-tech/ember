"use client";

import { useEffect, useRef, useState } from "react";
import { Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

/**
 * A name that saves when leaving the field or on Enter. An empty one is put back, and a field that was only
 * visited saves nothing, so it can't undo a rename someone else made meanwhile.
 */
export function NameInput({ value, onRename, ...props }: { value: string; onRename: (name: string) => void } & Pick<React.ComponentProps<typeof Input>, "maxLength" | "className" | "aria-label">) {
  const [draft, setDraft] = useState<string | null>(null);
  const initial = useRef(value);
  return (
    <Input
      {...props}
      value={draft ?? value}
      onFocus={() => {
        initial.current = value;
      }}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        const next = draft?.trim();
        setDraft(null);
        if (next && next !== initial.current && next !== value) onRename(next);
      }}
      onKeyDown={(event) => event.key === "Enter" && (event.preventDefault(), event.currentTarget.blur())}
    />
  );
}

// The bordered list that holds a board's labels or fields in the settings dialog
export const settingsListClassName = "grid divide-y overflow-hidden rounded-xl border";
