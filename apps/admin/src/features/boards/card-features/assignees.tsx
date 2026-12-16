"use client";

import { useState } from "react";
import { MAX_ASSIGNEES } from "@ember/contracts";
import { CheckIcon, PlusIcon, SearchIcon, UsersIcon, XIcon } from "lucide-react";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useBoardMembers, type BoardMemberSummary } from "../content/use-board-data";
import { defineCardFeatureUI } from "./types";

// Picks people from the board's members
export function MemberPicker({ selected, onToggle }: { selected: string[]; onToggle: (id: string) => void }) {
  const members = useBoardMembers();
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = members.filter((member) => member.name.toLowerCase().includes(needle) || member.username?.toLowerCase().includes(needle));
  return (
    <div className="grid gap-2">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search members…" aria-label="Search members" className="pl-8" />
      </div>
      <ul className="grid max-h-64 gap-0.5 overflow-y-auto">
        {shown.map((member) => {
          const isOn = selected.includes(member.id);
          return (
            <li key={member.id}>
              <button
                type="button"
                aria-pressed={isOn}
                disabled={!isOn && selected.length >= MAX_ASSIGNEES}
                onClick={() => onToggle(member.id)}
                className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
              >
                <UserAvatar user={member} className="size-6" />
                <span className="min-w-0 flex-1 truncate">
                  {member.name}
                  {member.username && <span className="ml-1.5 text-xs text-muted-foreground">@{member.username}</span>}
                </span>
                {isOn && <CheckIcon className="size-4 text-primary" />}
              </button>
            </li>
          );
        })}
        {shown.length === 0 && <li className="px-1.5 py-3 text-center text-sm text-muted-foreground">No members match.</li>}
      </ul>
    </div>
  );
}

export function useMemberLookup() {
  const members = useBoardMembers();
  return new Map(members.map((member) => [member.id, member]));
}

export function AvatarStack({ people, max = 3, size = "size-5" }: { people: BoardMemberSummary[]; max?: number; size?: string }) {
  const extra = people.length - max;
  return (
    <span className="flex -space-x-1.5" title={people.map((person) => person.name).join(", ")}>
      {people.slice(0, max).map((person) => (
        <UserAvatar key={person.id} user={person} className={cn(size, "ring-2 ring-card")} fallbackClassName="text-[0.5625rem]" />
      ))}
      {extra > 0 && <span className={cn(size, "z-10 flex items-center justify-center rounded-2xl bg-muted text-[0.5625rem] font-medium ring-2 ring-card")}>+{extra}</span>}
    </span>
  );
}

export const assigneesUI = defineCardFeatureUI<"assignees">({
  label: "Assignees",
  icon: UsersIcon,
  description: "Who's working on this card",
  keywords: ["members", "people", "owner", "assign", "responsible", "who"],
  faceSlot: "end",
  property: true,
  Face: function AssigneesFace({ face }) {
    const lookup = useMemberLookup();
    const people = face.flatMap((id) => lookup.get(id) ?? []);
    return people.length ? <AvatarStack people={people} /> : null;
  },
  Section: function AssigneesSection({ value, canEdit, save, remove, discard }) {
    const lookup = useMemberLookup();
    const ids = (value ?? []).filter((id) => lookup.has(id));
    const [open, setOpen] = useState(value === null);
    const toggle = (id: string) => {
      const next = ids.includes(id) ? ids.filter((entry) => entry !== id) : [...ids, id];
      if (next.length) save(next);
      else remove();
    };
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {ids.map((id) => {
          const member = lookup.get(id)!;
          return (
            <span key={id} className="group/person flex h-8 items-center gap-1.5 rounded-full border bg-background py-0.5 pr-1 pl-0.5 text-sm">
              <UserAvatar user={member} className="size-6" />
              <span className="max-w-40 truncate">{member.name}</span>
              {canEdit && (
                <button type="button" aria-label={`Unassign ${member.name}`} onClick={() => toggle(id)} className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                  <XIcon className="size-3.5" />
                </button>
              )}
            </span>
          );
        })}
        {canEdit && (
          <Popover
            open={open}
            onOpenChange={(next) => {
              setOpen(next);
              if (!next && value === null) discard();
            }}
          >
            <PopoverTrigger render={<Button variant="outline" size="icon-sm" className="rounded-full" aria-label="Assign people" title="Assign people" />}>
              <PlusIcon />
            </PopoverTrigger>
            <PopoverContent align="start" className="w-72">
              <MemberPicker selected={ids} onToggle={toggle} />
            </PopoverContent>
          </Popover>
        )}
      </div>
    );
  },
});
