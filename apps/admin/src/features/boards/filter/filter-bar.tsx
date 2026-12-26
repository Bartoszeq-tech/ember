"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { trpc } from "@/trpc/client";
import { useBoardContent } from "../content/board-content-provider";
import { CheckIcon, FilterIcon, SearchIcon, XIcon } from "lucide-react";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { labelPaint } from "../card-features/colors";
import { useCustomFields } from "../card-features/custom-fields";
import { LabelChip } from "../card-features/labels";
import { useBoardMembers, useFeatureSettings } from "../content/use-board-data";
import { plural } from "../content/confirm-delete-dialog";
import { emptyFilter, useBoardFilter, type BoardFilter } from "./board-filter";

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((entry) => entry !== id) : [...list, id]);

// Everything the dialog filters on; the search text stays in the bar
const withoutChoices = (filter: BoardFilter): BoardFilter => ({ ...emptyFilter, text: filter.text });

function Group({ title, count, onClear, children }: { title: string; count: number; onClear: () => void; children: React.ReactNode }) {
  return (
    <section className="grid gap-2">
      <div className="flex h-5 items-center gap-2">
        <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h3>
        {count > 1 && <span className="text-xs text-muted-foreground">any of {count}</span>}
        {count > 0 && (
          <button type="button" onClick={onClear} className="ml-auto rounded text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
            Clear
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </section>
  );
}

// One option to tick: a pill that gets a check mark and an outline when it's on
function Choice({ on, onClick, children, label }: { on: boolean; onClick: () => void; children: React.ReactNode; label?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "flex h-8 items-center gap-1.5 rounded-lg border px-2 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
        on ? "border-primary bg-primary/10" : "border-border hover:bg-muted/60",
      )}
    >
      <span className={cn("flex size-4 shrink-0 items-center justify-center rounded border", on ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
        {on && <CheckIcon className="size-3" />}
      </span>
      {children}
    </button>
  );
}

// Search plus a "Filter" dialog, above every view of the board. Press / to jump to the search.
// `archive` counts the archived cards instead of the ones on the board
export function FilterBar({ archive = false }: { archive?: boolean }) {
  const { filter, setFilter, clear, active, matches } = useBoardFilter();
  const { boardId } = useBoardContent();
  const content = trpc.boards.content.useQuery({ id: boardId }).data;
  const archived = trpc.boards.archivedCards.useQuery({ id: boardId }, { enabled: archive }).data;
  const [total, shown] = useMemo(() => {
    if (archive) {
      const cards = archived ?? [];
      return [cards.length, cards.filter((card) => matches(card, { list: card.list?.name ?? "", section: card.list?.section ?? "" })).length];
    }
    let all = 0;
    let found = 0;
    for (const section of content?.sections ?? []) {
      for (const list of section.lists) {
        for (const card of list.cards) {
          all++;
          if (matches(card, { list: list.name, section: section.name })) found++;
        }
      }
    }
    return [all, found];
  }, [content, archive, archived, matches]);
  const [labelSettings] = useFeatureSettings("labels");
  const labels = labelSettings?.labels ?? [];
  const members = useBoardMembers();
  const selectFields = useCustomFields().filter((field) => field.type === "select" && field.options.length);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const set = <K extends keyof BoardFilter>(key: K, value: BoardFilter[K]) => setFilter((current) => ({ ...current, [key]: value }));

  const chosen =
    filter.labels.length + filter.assignees.length + Object.values(filter.fields).reduce((sum, options) => sum + options.length, 0) + (filter.status === "all" ? 0 : 1);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== "/" || event.ctrlKey || event.metaKey || target.closest("input, textarea, [contenteditable], [role=dialog]")) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full max-w-xs">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={searchRef}
          value={filter.text}
          onChange={(event) => set("text", event.target.value)}
          onKeyDown={(event) => event.key === "Escape" && (set("text", ""), event.currentTarget.blur())}
          placeholder="Search cards…   /"
          aria-label="Search cards"
          className="h-8 bg-background pl-8"
        />
      </div>
      <Button variant={chosen ? "secondary" : "outline"} onClick={() => setOpen(true)}>
        <FilterIcon />
        Filter
        {chosen > 0 && <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground tabular-nums">{chosen}</span>}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[85svh] flex-col gap-0 p-0 sm:max-w-lg">
          <DialogHeader className="border-b p-4">
            <DialogTitle>Filter cards</DialogTitle>
            <DialogDescription>Cards must match every group you set; within a group, any choice matches.</DialogDescription>
          </DialogHeader>

          <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto p-4">
            <section className="grid gap-2">
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Status</h3>
              <SegmentedControl
                label="Status"
                value={filter.status}
                onChange={(status) => set("status", status)}
                options={[
                  { value: "all", label: "All cards" },
                  { value: "open", label: "Open" },
                  { value: "done", label: "Done" },
                ]}
                className="justify-self-start"
              />
            </section>
            {labels.length > 0 && (
              <Group title="Labels" count={filter.labels.length} onClear={() => set("labels", [])}>
                {labels.map((label) => (
                  <Choice
                    key={label.id}
                    label={label.name || `${labelPaint(label.color).label} label`}
                    on={filter.labels.includes(label.id)}
                    onClick={() => set("labels", toggle(filter.labels, label.id))}
                  >
                    <LabelChip label={label} />
                  </Choice>
                ))}
              </Group>
            )}
            {members.length > 1 && (
              <Group title="Assignees" count={filter.assignees.length} onClear={() => set("assignees", [])}>
                {members.map((member) => (
                  <Choice key={member.id} label={member.name} on={filter.assignees.includes(member.id)} onClick={() => set("assignees", toggle(filter.assignees, member.id))}>
                    <UserAvatar user={member} className="size-5" fallbackClassName="text-[0.5625rem]" />
                    {member.name}
                  </Choice>
                ))}
              </Group>
            )}
            {selectFields.map((field) => {
              const picked = filter.fields[field.id] ?? [];
              return (
                <Group key={field.id} title={field.name} count={picked.length} onClear={() => set("fields", { ...filter.fields, [field.id]: [] })}>
                  {field.options.map((option) => (
                    <Choice
                      key={option.id}
                      label={option.name}
                      on={picked.includes(option.id)}
                      onClick={() => set("fields", { ...filter.fields, [field.id]: toggle(picked, option.id) })}
                    >
                      <span className={cn("rounded px-1.5 py-0.5 text-xs font-medium", labelPaint(option.color).soft.className)} style={labelPaint(option.color).soft.style}>{option.name}</span>
                    </Choice>
                  ))}
                </Group>
              );
            })}
          </div>

          <DialogFooter className="m-0 items-center rounded-b-xl border-t p-4 sm:justify-between">
            <span className="text-sm text-muted-foreground tabular-nums">
              {active ? `Showing ${shown} of ${plural(total, "card")}` : `All ${plural(total, "card")} shown`}
            </span>
            <div className="flex gap-2">
              <Button variant="ghost" disabled={chosen === 0} onClick={() => setFilter(withoutChoices)}>
                Clear filters
              </Button>
              <Button onClick={() => setOpen(false)}>Done</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {active && (
        <>
          <span className="text-sm text-muted-foreground tabular-nums">
            {shown} of {total} cards
          </span>
          <Button variant="ghost" onClick={clear}>
            <XIcon /> Clear
          </Button>
        </>
      )}
    </div>
  );
}
