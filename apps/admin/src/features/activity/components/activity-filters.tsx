"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AUDIT_ACTION_KEYS,
  AUDIT_GROUPS,
  auditActionsInGroup,
  type AuditAction,
} from "@anymatch/contracts";
import {
  ChevronDownIcon,
  ListFilterIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TournamentSelect } from "@/features/tournaments/components/tournament-select";
import { cn } from "@/lib/utils";
import { actionIcons, toneClasses } from "../icons";
import { actionNames, groupLabels } from "../labels";

const SEARCH_DEBOUNCE_MS = 300;
const ALL = "all";

const rangeItems = [
  { value: ALL, label: "All time" },
  { value: "1", label: "Last 24 hours" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

export type ActivityFilterValues = {
  search: string;
  actions: AuditAction[];
  tournamentId: string | null;
  sinceDays: number | null;
};

const isAction = (value: string): value is AuditAction =>
  (AUDIT_ACTION_KEYS as string[]).includes(value);

// Filters live in the URL, so a filtered view can be shared or bookmarked
export function useActivityFilters() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const since = Number(params.get("since"));
  const values: ActivityFilterValues = {
    search: params.get("q") ?? "",
    actions: (params.get("events") ?? "").split(",").filter(isAction),
    tournamentId: params.get("tournament"),
    sinceDays: Number.isInteger(since) && since > 0 ? since : null,
  };

  function update(changes: Partial<ActivityFilterValues>) {
    const next = { ...values, ...changes };
    const query = new URLSearchParams();
    if (next.search) query.set("q", next.search);
    if (next.actions.length) query.set("events", next.actions.join(","));
    if (next.tournamentId) query.set("tournament", next.tournamentId);
    if (next.sinceDays) query.set("since", String(next.sinceDays));
    const search = query.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, {
      scroll: false,
    });
  }

  const active = !!(
    values.search ||
    values.actions.length ||
    values.tournamentId ||
    values.sinceDays
  );
  return { values, update, active };
}

function EventPicker({
  selected,
  onChange,
  groups,
}: {
  selected: AuditAction[];
  onChange: (actions: AuditAction[]) => void;
  groups: readonly (typeof AUDIT_GROUPS)[number][];
}) {
  const [query, setQuery] = useState("");
  const chosen = new Set(selected);
  const needle = query.trim().toLowerCase();

  const sections = useMemo(
    () =>
      groups
        .map((group) => ({
          group,
          all: auditActionsInGroup(group),
          shown: auditActionsInGroup(group).filter(
            (action) =>
              !needle ||
              actionNames[action].toLowerCase().includes(needle) ||
              action.includes(needle),
          ),
        }))
        .filter((section) => section.shown.length > 0),
    [groups, needle],
  );

  function toggle(actions: AuditAction[], on: boolean) {
    const next = new Set(chosen);
    for (const action of actions) {
      if (on) next.add(action);
      else next.delete(action);
    }
    onChange(AUDIT_ACTION_KEYS.filter((action) => next.has(action)));
  }

  const wholeGroup = groups.find((group) => {
    const all = auditActionsInGroup(group);
    return (
      all.length === selected.length &&
      all.every((action) => chosen.has(action))
    );
  });
  const summary =
    selected.length === 0
      ? "All events"
      : selected.length === 1
        ? actionNames[selected[0]!]
        : wholeGroup
          ? groupLabels[wholeGroup]
          : `${selected.length} events`;

  return (
    <Popover onOpenChange={(open) => !open && setQuery("")}>
      <PopoverTrigger
        aria-label="Filter by event"
        className={cn(
          "flex h-9 w-full items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent pr-2 pl-2.5 text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-52 dark:bg-input/30 dark:hover:bg-input/50",
          selected.length === 0 && "text-muted-foreground",
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <ListFilterIcon className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{summary}</span>
        </span>
        <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b p-2">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Find an event…"
              aria-label="Find an event"
              className="h-8 pl-8"
            />
          </div>
        </div>
        <div className="max-h-80 overflow-y-auto overscroll-contain p-1">
          {sections.length === 0 && (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">
              No events found.
            </p>
          )}
          {sections.map(({ group, all, shown }) => {
            const count = all.filter((action) => chosen.has(action)).length;
            return (
              <div key={group} className="py-1">
                <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-muted">
                  <Checkbox
                    checked={count === all.length}
                    indeterminate={count > 0 && count < all.length}
                    onCheckedChange={() => toggle(all, count < all.length)}
                  />
                  <span className="flex-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    {groupLabels[group]}
                  </span>
                  {count > 0 && (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {count}/{all.length}
                    </span>
                  )}
                </label>
                {shown.map((action) => {
                  const { icon: Icon, tone } = actionIcons[action];
                  return (
                    <label
                      key={action}
                      className="flex cursor-pointer items-center gap-2.5 rounded-md py-1.5 pr-2 pl-4 hover:bg-muted"
                    >
                      <Checkbox
                        checked={chosen.has(action)}
                        onCheckedChange={(checked) => toggle([action], checked)}
                      />
                      <span
                        className={cn(
                          "flex size-5 items-center justify-center rounded ring-1 ring-inset",
                          toneClasses[tone],
                        )}
                      >
                        <Icon className="size-3" />
                      </span>
                      <span className="truncate">{actionNames[action]}</span>
                    </label>
                  );
                })}
              </div>
            );
          })}
        </div>
        {selected.length > 0 && (
          <div className="flex items-center justify-between border-t px-3 py-2 text-xs text-muted-foreground">
            <span>{selected.length} selected</span>
            <button
              type="button"
              className="transition-colors hover:text-foreground"
              onClick={() => onChange([])}
            >
              Clear selection
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

type ActivityFiltersProps = {
  filters: ReturnType<typeof useActivityFilters>;
  scope: "instance" | "tournament" | "user";
};

export function ActivityFilters({
  filters: { values, update, active },
  scope,
}: ActivityFiltersProps) {
  const [search, setSearch] = useState(values.search);

  useEffect(() => setSearch(values.search), [values.search]);

  useEffect(() => {
    if (search.trim() === values.search) return;
    const timeout = setTimeout(
      () => update({ search: search.trim() }),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timeout);
  }, [search]);

  const groups =
    scope === "tournament"
      ? AUDIT_GROUPS.filter((group) => group !== "auth")
      : AUDIT_GROUPS;
  const selectedNames =
    values.actions.length > 1 && values.actions.length <= 4
      ? values.actions
      : [];

  return (
    <div className="grid gap-2">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search people, tournaments, roles or IP addresses…"
            aria-label="Search activity"
            className="pl-8"
          />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <EventPicker
            selected={values.actions}
            onChange={(actions) => update({ actions })}
            groups={groups}
          />
          {scope === "instance" && (
            <TournamentSelect
              allOption
              value={values.tournamentId}
              onValueChange={(tournamentId) => update({ tournamentId })}
              placeholder="All tournaments"
              className="sm:w-56"
            />
          )}
          <Select
            items={rangeItems}
            value={values.sinceDays ? String(values.sinceDays) : ALL}
            onValueChange={(value) =>
              update({
                sinceDays: value && value !== ALL ? Number(value) : null,
              })
            }
          >
            <SelectTrigger
              className="w-full sm:w-40"
              aria-label="Filter by time"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {rangeItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {(selectedNames.length > 0 || active) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {selectedNames.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedNames.map((action) => (
                <Badge key={action} variant="secondary" className="gap-1 pr-1">
                  {actionNames[action]}
                  <button
                    type="button"
                    aria-label={`Remove ${actionNames[action]}`}
                    className="rounded-sm text-muted-foreground transition-colors hover:text-foreground"
                    onClick={() =>
                      update({
                        actions: values.actions.filter(
                          (item) => item !== action,
                        ),
                      })
                    }
                  >
                    <XIcon className="size-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
          {active && (
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto text-muted-foreground"
              onClick={() => {
                setSearch("");
                update({
                  search: "",
                  actions: [],
                  tournamentId: null,
                  sinceDays: null,
                });
              }}
            >
              <XIcon />
              Clear filters
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
