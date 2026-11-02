"use client";

import Link from "next/link";
import { ALL_PERMISSIONS } from "@anymatch/contracts";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { rolePath, tournamentPath } from "@/config/navigation";
import { RoleBadge } from "@/features/roles/components/role-badge";
import { TournamentIcon } from "@/features/tournaments/components/tournament-icon";
import { trpc } from "@/trpc/client";
import type { Role, Tournament, UserDetail } from "@/trpc/types";

type Assignment = UserDetail["roles"][number];

function permissionSummary(role: Role) {
  if (role.permissions.includes(ALL_PERMISSIONS)) {
    return "Full access";
  }
  const count = role.permissions.length;
  return `${count} ${count === 1 ? "permission" : "permissions"}`;
}

function TournamentChip({ id, tournament }: { id: string; tournament: Tournament | undefined }) {
  return (
    <Badge
      variant="outline"
      className="h-7 gap-1.5 rounded-md pr-2 pl-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      render={<Link href={tournamentPath(id)} />}
    >
      {tournament && <TournamentIcon tournament={tournament} className="size-5 rounded-sm" />}
      <span className="max-w-40 truncate">{tournament?.name ?? "Unknown tournament"}</span>
    </Badge>
  );
}

function RoleItem({ role, assignments, tournaments }: { role: Role; assignments: Assignment[]; tournaments: Tournament[] }) {
  const scoped = assignments.every((assignment) => assignment.tournament !== null);

  return (
    <li className="flex flex-col gap-3 rounded-xl border p-3.5">
      <div className="flex items-center gap-3">
        <Link href={rolePath(role.id)} className="min-w-0 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <RoleBadge role={role} />
        </Link>
        <span className="ml-auto shrink-0 text-xs text-muted-foreground">{permissionSummary(role)}</span>
      </div>

      {scoped && (
        <div className="flex flex-wrap gap-1.5">
          {assignments.map((assignment) => (
            <TournamentChip
              key={assignment.assignmentId}
              id={assignment.tournament!.id}
              tournament={tournaments.find((tournament) => tournament.id === assignment.tournament!.id)}
            />
          ))}
        </div>
      )}
    </li>
  );
}

function RoleItemSkeleton() {
  return (
    <li className="flex flex-col gap-3 rounded-xl border p-3.5">
      <Skeleton className="h-5 w-28" />
    </li>
  );
}

export function UserRoleList({ assignments }: { assignments: Assignment[] }) {
  const roles = trpc.roles.list.useQuery();
  const tournaments = trpc.tournaments.list.useQuery();

  const error = roles.error ?? tournaments.error;
  if (error) {
    return <ErrorAlert error={error} />;
  }

  if (!roles.data || !tournaments.data) {
    return (
      <ul className="grid gap-3">
        {Array.from({ length: Math.min(assignments.length, 3) }, (_, index) => (
          <RoleItemSkeleton key={index} />
        ))}
      </ul>
    );
  }

  const held = roles.data
    .map((role) => ({ role, assignments: assignments.filter((assignment) => assignment.roleId === role.id) }))
    .filter((entry) => entry.assignments.length > 0)
    .sort((a, b) => {
      const aEverywhere = a.assignments.some((assignment) => assignment.tournament === null);
      const bEverywhere = b.assignments.some((assignment) => assignment.tournament === null);
      return Number(bEverywhere) - Number(aEverywhere) || a.role.name.localeCompare(b.role.name);
    });

  return (
    <ul className="grid gap-3">
      {held.map((entry) => (
        <RoleItem key={entry.role.id} role={entry.role} assignments={entry.assignments} tournaments={tournaments.data} />
      ))}
    </ul>
  );
}
