"use client";

import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { DataTable, DataTableSortHeader } from "@/components/shared/data-table";
import { ErrorAlert } from "@/components/shared/error-alert";
import { UserAvatar } from "@/components/shared/user-avatar";
import { RoleBadge } from "@/features/access/components/role-badge";
import { userPath } from "@/config/navigation";
import { trpc } from "@/trpc/client";
import type { RouterOutputs } from "@/trpc/types";

type UserRow = RouterOutputs["users"]["list"][number];

const columns: ColumnDef<UserRow>[] = [
  {
    id: "user",
    accessorFn: (user) => `${user.name} ${user.email}`,
    sortingFn: (a, b) => a.original.name.localeCompare(b.original.name),
    header: ({ column }) => <DataTableSortHeader column={column} title="User" />,
    cell: ({ row }) => {
      const user = row.original;
      return (
        <div className="flex items-center gap-3">
          <UserAvatar user={user} />
          <div className="grid leading-tight">
            <span className="font-medium">{user.name}</span>
            <span className="text-xs text-muted-foreground">{user.email}</span>
          </div>
        </div>
      );
    },
  },
  {
    id: "roles",
    accessorFn: (user) => user.roles.map((role) => `${role.name} ${role.tournament?.name ?? "Instance"}`).join(" "),
    sortingFn: (a, b) => a.original.roles.length - b.original.roles.length,
    header: ({ column }) => <DataTableSortHeader column={column} title="Roles" />,
    meta: { className: "whitespace-normal" },
    cell: ({ row }) => {
      const { roles } = row.original;
      return (
        <div className="flex flex-wrap gap-1.5">
          {roles.length === 0 && <span className="text-sm text-muted-foreground">No roles</span>}
          {roles.map((role) => (
            <RoleBadge key={role.assignmentId} role={role} scope={role.tournament?.name ?? "Instance"} />
          ))}
        </div>
      );
    },
  },
];

export function UsersTable() {
  const router = useRouter();
  const users = trpc.users.list.useQuery();

  if (users.error) {
    return <ErrorAlert error={users.error} />;
  }

  return (
    <DataTable
      columns={columns}
      data={users.data}
      isLoading={users.isPending}
      searchPlaceholder="Search by name, email or role…"
      onRowClick={(user) => router.push(userPath(user.id))}
    />
  );
}
