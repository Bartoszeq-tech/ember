"use client";

import { PencilIcon } from "lucide-react";
import { UserAvatar } from "@/components/shared/user-avatar";
import { cn } from "@/lib/utils";
import { useCardViewers, useEditors, useJustChanged, useViewers } from "./live-provider";

/** "Currently edited by X", shown next to what someone else is typing in. Compact shows just who. */
export function EditingTag({ target, within, compact, className }: { target: string; within?: boolean; compact?: boolean; className?: string }) {
  const editors = useEditors(target, within);
  if (!editors.length) return null;
  const names = editors.map((editor) => (editor.me ? "you in another tab" : editor.name)).join(", ");
  const label = `Currently edited by ${names}`;
  return (
    <span
      role="status"
      title={label}
      className={cn(
        "inline-flex h-5 max-w-full min-w-0 items-center gap-1 rounded-full bg-amber-500/15 pr-2 pl-0.5 text-xs font-medium tracking-normal text-amber-800 normal-case animate-in fade-in dark:text-amber-300",
        className,
      )}
    >
      <UserAvatar user={editors[0]!} className="size-4 shrink-0" fallbackClassName="text-[0.5rem]" />
      <PencilIcon aria-hidden className="size-3 shrink-0" />
      <span className="truncate">
        {compact ? (
          <>
            <span className="sr-only">Currently edited by </span>
            {names}
          </>
        ) : (
          label
        )}
      </span>
    </span>
  );
}

function People({ people, max, size, ring }: { people: { user: { id: string; name: string; image: string | null }; editing: string | null }[]; max: number; size: string; ring: string }) {
  const extra = people.length - max;
  return (
    <span className="flex -space-x-1">
      {people.slice(0, max).map(({ user, editing }) => (
        <span key={user.id} title={editing ? `${user.name} is editing` : `${user.name} is here`} className="relative">
          <UserAvatar user={user} className={cn(size, "ring-2", editing ? "ring-amber-400" : ring)} fallbackClassName="text-[0.5625rem]" />
        </span>
      ))}
      {extra > 0 && <span className={cn(size, "z-10 flex items-center justify-center rounded-2xl bg-muted text-[0.5625rem] font-medium text-foreground ring-2", ring)}>+{extra}</span>}
    </span>
  );
}

// Who else has the board open right now, for its header
export function BoardViewers() {
  const people = useViewers();
  if (!people.length) return null;
  return (
    <span className="flex items-center gap-1.5 text-sm text-white/80" aria-label={`Also here: ${people.map((person) => person.user.name).join(", ")}`}>
      · <People people={people} max={5} size="size-5" ring="ring-white/50" />
      {people.length === 1 ? `${people[0]!.user.name} is here too` : `${people.length} others here`}
    </span>
  );
}

// Who else has this card open, for its window
export function CardViewers({ cardId }: { cardId: string }) {
  const people = useCardViewers(cardId);
  if (!people.length) return null;
  return (
    <span className="mr-1 flex h-7 items-center" aria-label={`Also viewing: ${people.map((person) => person.user.name).join(", ")}`}>
      <People people={people} max={4} size="size-6" ring="ring-background" />
    </span>
  );
}

// Drawn over a card on the board: who has it open, and a short highlight when someone else changes it
export function CardActivity({ cardId }: { cardId: string }) {
  const people = useCardViewers(cardId);
  const changed = useJustChanged(cardId);
  return (
    <>
      <span
        aria-hidden
        className={cn("pointer-events-none absolute inset-0 rounded-lg ring-2 ring-primary transition-opacity duration-700", changed ? "opacity-70" : "opacity-0")}
      />
      {people.length > 0 && (
        <span className="absolute -top-1.5 -right-1 z-10 animate-in fade-in">
          <People people={people} max={3} size="size-5" ring="ring-card" />
        </span>
      )}
    </>
  );
}
