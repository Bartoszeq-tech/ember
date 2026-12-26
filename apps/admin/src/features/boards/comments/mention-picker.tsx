"use client";

import { UserAvatar } from "@/components/shared/user-avatar";
import { cn } from "@/lib/utils";
import type { BoardMemberSummary } from "../content/use-board-data";

const MAX_SHOWN = 6;

// The "@…" being typed right before the cursor
export function mentionBefore(text: string, cursor: number) {
  const match = /(?:^|[\s(])@([\w.]*)$/.exec(text.slice(0, cursor));
  return match ? { query: match[1]!.toLowerCase(), start: cursor - match[1]!.length - 1 } : null;
}

export function matchPeople(people: BoardMemberSummary[], query: string) {
  const rank = (person: BoardMemberSummary) => {
    const username = person.username?.toLowerCase();
    if (!username) return -1;
    if (username.startsWith(query)) return 0;
    if (person.name.toLowerCase().split(/\s+/).some((part) => part.startsWith(query))) return 1;
    return username.includes(query) ? 2 : -1;
  };
  return people
    .map((person) => ({ person, rank: rank(person) }))
    .filter((entry) => entry.rank !== -1)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, MAX_SHOWN)
    .map((entry) => entry.person);
}

// Board members matching what's typed after "@". The editor keeps the focus and handles the keys
export function MentionPicker({ id, people, active, onPick }: { id: string; people: BoardMemberSummary[]; active: number; onPick: (person: BoardMemberSummary) => void }) {
  return (
    <ul id={id} role="listbox" aria-label="Mention someone" className="border-t bg-popover p-1">
      {people.map((person, index) => (
        <li
          key={person.id}
          id={`${id}-${index}`}
          role="option"
          aria-selected={index === active}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onPick(person)}
          className={cn("flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-muted", index === active && "bg-muted")}
        >
          <UserAvatar user={person} className="size-5 shrink-0" fallbackClassName="text-[0.5625rem]" />
          <span className="truncate font-medium">{person.name}</span>
          <span className="truncate text-xs text-muted-foreground">@{person.username}</span>
        </li>
      ))}
    </ul>
  );
}
