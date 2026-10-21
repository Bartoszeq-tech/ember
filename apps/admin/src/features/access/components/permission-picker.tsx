"use client";

import { ALL_PERMISSIONS } from "@anymatch/contracts";
import { GlobeIcon, ShieldCheckIcon, TrophyIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { RouterOutputs } from "@/trpc/types";

export type PermissionGroup = RouterOutputs["roles"]["permissionGroups"][number];

export type PermissionScopeFilter = "all" | "instance" | "tournament";

type PermissionPickerProps = {
  groups: PermissionGroup[] | undefined;
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
  // Narrows the visible permissions; select-all on a group only affects what's visible
  search?: string;
  scope?: PermissionScopeFilter;
};

function matches(permission: PermissionGroup["permissions"][number], group: PermissionGroup, search: string, scope: PermissionScopeFilter) {
  if (scope !== "all" && permission.tournamentScoped !== (scope === "tournament")) {
    return false;
  }
  const haystack = `${permission.key} ${permission.description} ${group.label}`.toLowerCase();
  return haystack.includes(search);
}

export function ScopeBadge({ tournamentScoped }: { tournamentScoped: boolean }) {
  return tournamentScoped ? (
    <Badge variant="outline" className="text-muted-foreground">
      <TrophyIcon /> Tournament
    </Badge>
  ) : (
    <Badge variant="outline" className="text-muted-foreground">
      <GlobeIcon /> Instance
    </Badge>
  );
}

// Permissions grouped by the module that registered them, with a select-all per group
export function PermissionPicker({
  groups,
  value,
  onChange,
  disabled = false,
  search = "",
  scope = "all",
}: PermissionPickerProps) {
  const fullAccess = value.includes(ALL_PERMISSIONS);
  const selected = new Set(value);
  const query = search.trim().toLowerCase();

  const visibleGroups = groups
    ?.map((group) => ({
      group,
      visible: group.permissions.filter((permission) => matches(permission, group, query, scope)),
    }))
    .filter((entry) => entry.visible.length > 0);

  function toggle(keys: string[], checked: boolean) {
    const next = new Set(selected);
    for (const key of keys) {
      if (checked) next.add(key);
      else next.delete(key);
    }
    onChange([...next]);
  }

  return (
    <div className="grid gap-3">
      <label
        className={cn(
          "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50",
          fullAccess && "border-primary/30 bg-primary/5 dark:border-primary/20 dark:bg-primary/10",
          disabled && "pointer-events-none opacity-60",
        )}
      >
        <Checkbox
          checked={fullAccess}
          disabled={disabled}
          onCheckedChange={(checked) => toggle([ALL_PERMISSIONS], checked)}
          className="mt-0.5"
        />
        <span className="grid gap-0.5">
          <span className="flex items-center gap-1.5 font-medium">
            <ShieldCheckIcon className="size-4 text-primary" /> Full access
          </span>
          <span className="text-sm text-muted-foreground">
            Every permission, including ones added by modules installed later.
          </span>
        </span>
      </label>

      {visibleGroups === undefined ? (
        Array.from({ length: 2 }, (_, index) => <Skeleton key={index} className="h-32 w-full" />)
      ) : visibleGroups.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          No permissions match your filters.
        </p>
      ) : (
        visibleGroups.map(({ group, visible }) => (
            <PermissionGroupSection
              key={group.key}
              group={group}
              visible={visible}
              selected={selected}
              fullAccess={fullAccess}
              disabled={disabled || fullAccess}
              onToggle={toggle}
            />
          ))
      )}
    </div>
  );
}

type PermissionGroupSectionProps = {
  group: PermissionGroup;
  visible: PermissionGroup["permissions"];
  selected: Set<string>;
  fullAccess: boolean;
  disabled: boolean;
  onToggle: (keys: string[], checked: boolean) => void;
};

function PermissionGroupSection({ group, visible, selected, fullAccess, disabled, onToggle }: PermissionGroupSectionProps) {
  const total = group.permissions.length;
  const selectedCount = fullAccess ? total : group.permissions.filter((permission) => selected.has(permission.key)).length;
  const visibleKeys = visible.map((permission) => permission.key);
  const visibleSelected = fullAccess ? visibleKeys.length : visibleKeys.filter((key) => selected.has(key)).length;
  const allSelected = visibleSelected === visibleKeys.length;

  return (
    <fieldset className={cn("overflow-hidden rounded-lg border", disabled && "opacity-60")} disabled={disabled}>
      <label className="flex cursor-pointer items-start gap-3 border-b bg-muted/40 p-3 has-disabled:cursor-default">
        <Checkbox
          checked={allSelected}
          indeterminate={visibleSelected > 0 && !allSelected}
          disabled={disabled}
          onCheckedChange={(checked) => onToggle(visibleKeys, checked)}
          className="mt-0.5"
        />
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="font-medium">{group.label}</span>
          <span className="text-sm text-muted-foreground">{group.description}</span>
        </span>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {selectedCount}/{total}
        </span>
      </label>

      <ul className="divide-y">
        {visible.map((permission) => (
          <li key={permission.key}>
            <label className="flex cursor-pointer items-start gap-3 py-2.5 pr-3 pl-10 transition-colors hover:bg-muted/30 has-disabled:cursor-default has-disabled:hover:bg-transparent">
              <Checkbox
                checked={fullAccess || selected.has(permission.key)}
                disabled={disabled}
                onCheckedChange={(checked) => onToggle([permission.key], checked)}
                className="mt-0.5"
              />
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="text-sm">{permission.description}</span>
                <code className="truncate font-mono text-xs text-muted-foreground">{permission.key}</code>
              </span>
              <ScopeBadge tournamentScoped={permission.tournamentScoped} />
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
