"use client";

import Link from "next/link";
import { ALL_PERMISSIONS } from "@ember/contracts";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Skeleton } from "@/components/ui/skeleton";
import { rolePath } from "@/config/navigation";
import { RoleBadge } from "@/features/roles/components/role-badge";
import { trpc } from "@/trpc/client";
import type { Role, UserDetail } from "@/trpc/types";

type Assignment = UserDetail["roles"][number];

function permissionSummary(role: Role) {
  if (role.permissions.includes(ALL_PERMISSIONS)) {
    return "Full access";
  }
  const count = role.permissions.length;
  return `${count} ${count === 1 ? "permission" : "permissions"}`;
}

function RoleItem({ role }: { role: Role }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border p-3.5">
      <Link href={rolePath(role.id)} className="min-w-0 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <RoleBadge role={role} />
      </Link>
      <span className="ml-auto shrink-0 text-xs text-muted-foreground">{permissionSummary(role)}</span>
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
  if (roles.error) {
    return <ErrorAlert error={roles.error} />;
  }

  if (!roles.data) {
    return (
      <ul className="grid gap-3">
        {Array.from({ length: Math.min(assignments.length, 3) }, (_, index) => (
          <RoleItemSkeleton key={index} />
        ))}
      </ul>
    );
  }

  const heldIds = new Set(assignments.map((assignment) => assignment.roleId));
  const held = roles.data.filter((role) => heldIds.has(role.id)).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <ul className="grid gap-3">
      {held.map((role) => (
        <RoleItem key={role.id} role={role} />
      ))}
    </ul>
  );
}
