"use client";

import { useState } from "react";
import { GlobeIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { TournamentIcon } from "@/features/tournaments/components/tournament-icon";
import { TournamentSelect } from "@/features/tournaments/components/tournament-select";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import type { Role, Tournament } from "@/trpc/types";
import { summarizeRoleScope } from "../role-scope";
import { RoleBadge } from "./role-badge";
import { ScopeBadge } from "./scope-badge";

// A role held instance-wide (tournamentId null) or inside one tournament
export type RoleGrant = { roleId: string; tournamentId: string | null };

type RoleChecklistProps = {
  value: RoleGrant[];
  onChange?: (grants: RoleGrant[]) => void;
  disabled?: boolean;
  // Lists only the roles held, without controls
  readOnly?: boolean;
};

type Mode = "everywhere" | "specific";

function ModeToggle({ mode, onChange, disabled }: { mode: Mode; onChange: (mode: Mode) => void; disabled?: boolean }) {
  const options: { value: Mode; label: string }[] = [
    { value: "everywhere", label: "Everywhere" },
    { value: "specific", label: "Specific tournaments" },
  ];

  return (
    <div role="group" aria-label="Applies to" className="inline-flex rounded-lg border bg-muted/40 p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={mode === option.value}
          disabled={disabled}
          onClick={() => onChange(option.value)}
          className="h-7 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors outline-none select-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function TournamentChip({ tournament, onRemove }: { tournament: Tournament | undefined; onRemove?: () => void }) {
  return (
    <Badge variant="outline" className="h-7 gap-1.5 rounded-md pr-1 pl-1">
      {tournament && <TournamentIcon tournament={tournament} className="size-5 rounded-sm" />}
      <span className="max-w-40 truncate">{tournament?.name ?? "Unknown tournament"}</span>
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${tournament?.name ?? "tournament"}`}
          onClick={onRemove}
          className="flex size-5 items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <XIcon className="size-3" />
        </button>
      )}
    </Badge>
  );
}

type RoleRowProps = {
  role: Role;
  grants: RoleGrant[];
  scope: { hasInstance: boolean; hasTournament: boolean };
  awaitingTournament: boolean;
  tournaments: Tournament[];
  disabled: boolean;
  readOnly: boolean;
  onChange: (grants: RoleGrant[], awaitingTournament: boolean) => void;
};

function RoleRow({ role, grants, scope, awaitingTournament, tournaments, disabled, readOnly, onChange }: RoleRowProps) {
  const everywhere = grants.some((grant) => grant.tournamentId === null);
  const tournamentIds = grants.flatMap((grant) => (grant.tournamentId ? [grant.tournamentId] : []));
  const checked = grants.length > 0 || awaitingTournament;
  const mode: Mode = everywhere || !checked ? "everywhere" : "specific";
  const findTournament = (id: string) => tournaments.find((tournament) => tournament.id === id);
  const checkboxId = `role-${role.id}`;

  const instanceGrant = { roleId: role.id, tournamentId: null };
  const withTournaments = (ids: string[]) => ids.map((tournamentId) => ({ roleId: role.id, tournamentId }));

  return (
    <li className="grid gap-3 py-3.5">
      <div className="flex items-start gap-3">
        {!readOnly && (
          <Checkbox
            id={checkboxId}
            className="mt-0.5"
            checked={checked}
            disabled={disabled}
            onCheckedChange={(next) => onChange(next ? [instanceGrant] : [], false)}
          />
        )}
        <label htmlFor={readOnly ? undefined : checkboxId} className={cn("grid min-w-0 flex-1 gap-1", !readOnly && "cursor-pointer")}>
          <span className="flex flex-wrap items-center gap-1.5">
            <RoleBadge role={role} />
            {scope.hasInstance && <ScopeBadge tournamentScoped={false} />}
            {scope.hasTournament && <ScopeBadge tournamentScoped />}
          </span>
          {role.description && <span className="text-sm text-muted-foreground">{role.description}</span>}
        </label>
      </div>

      {checked && (
        <div className={cn("grid gap-2.5", !readOnly && "pl-7")}>
          {!readOnly && scope.hasTournament && (
            <ModeToggle
              mode={mode}
              disabled={disabled}
              onChange={(next) => (next === "everywhere" ? onChange([instanceGrant], false) : onChange([], true))}
            />
          )}

          {mode === "everywhere" ? (
            readOnly && (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <GlobeIcon className="size-3.5" /> Everywhere
              </span>
            )
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {tournamentIds.map((id) => (
                <TournamentChip
                  key={id}
                  tournament={findTournament(id)}
                  onRemove={
                    readOnly || disabled
                      ? undefined
                      : () => {
                          const rest = tournamentIds.filter((other) => other !== id);
                          onChange(withTournaments(rest), rest.length === 0);
                        }
                  }
                />
              ))}
              {!readOnly && (
                <TournamentSelect
                  value={null}
                  onValueChange={(id) => id && onChange(withTournaments([...tournamentIds, id]), false)}
                  exclude={tournamentIds}
                  placeholder="Add a tournament…"
                  disabled={disabled}
                  className="h-7 w-56"
                />
              )}
            </div>
          )}

          {!readOnly && mode === "specific" && tournamentIds.length === 0 && (
            <p className="flex items-center gap-1.5 text-xs text-warning">
              <TriangleAlertIcon className="size-3.5 shrink-0" />
              Pick at least one tournament, or this role won&apos;t be granted.
            </p>
          )}
        </div>
      )}
    </li>
  );
}

function RoleRowSkeleton() {
  return (
    <li className="flex items-start gap-3 py-3.5">
      <Skeleton className="size-4" />
      <div className="grid flex-1 gap-1.5">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-64" />
      </div>
    </li>
  );
}

export function RoleChecklist({ value, onChange, disabled = false, readOnly = false }: RoleChecklistProps) {
  const roles = trpc.roles.list.useQuery();
  const groups = trpc.roles.permissionGroups.useQuery();
  const tournaments = trpc.tournaments.list.useQuery();

  // Roles switched to "Specific tournaments" before any tournament was picked
  const [awaiting, setAwaiting] = useState<Set<string>>(new Set());

  const error = roles.error ?? groups.error ?? tournaments.error;
  if (error) {
    return <ErrorAlert error={error} />;
  }

  if (!roles.data || !groups.data || !tournaments.data) {
    return (
      <ul className="divide-y">
        {Array.from({ length: 3 }, (_, index) => (
          <RoleRowSkeleton key={index} />
        ))}
      </ul>
    );
  }

  const visible = readOnly ? roles.data.filter((role) => value.some((grant) => grant.roleId === role.id)) : roles.data;
  if (visible.length === 0) {
    return <p className="text-sm text-muted-foreground">{readOnly ? "No roles assigned." : "No roles exist yet."}</p>;
  }

  function updateRole(roleId: string, grants: RoleGrant[], awaitingTournament: boolean) {
    onChange?.([...value.filter((grant) => grant.roleId !== roleId), ...grants]);
    setAwaiting((current) => {
      const next = new Set(current);
      if (awaitingTournament) {
        next.add(roleId);
      } else {
        next.delete(roleId);
      }
      return next;
    });
  }

  return (
    <ul className="divide-y">
      {visible.map((role) => (
        <RoleRow
          key={role.id}
          role={role}
          grants={value.filter((grant) => grant.roleId === role.id)}
          scope={summarizeRoleScope(role, groups.data)}
          awaitingTournament={awaiting.has(role.id)}
          tournaments={tournaments.data}
          disabled={disabled}
          readOnly={readOnly}
          onChange={(grants, awaitingTournament) => updateRole(role.id, grants, awaitingTournament)}
        />
      ))}
    </ul>
  );
}
