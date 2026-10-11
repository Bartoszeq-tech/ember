"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { DataTable, DataTableSortHeader } from "@/components/shared/data-table";
import { ErrorAlert } from "@/components/shared/error-alert";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { UserSheet, type UserRow } from "@/features/access/components/user-sheet";
import { trpc } from "@/trpc/client";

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
            <Badge key={role.assignmentId} variant={role.tournament ? "outline" : "secondary"}>
              {role.name}
              <span className="text-muted-foreground">· {role.tournament ? role.tournament.name : "Instance"}</span>
            </Badge>
          ))}
        </div>
      );
    },
  },
];

export function UsersTable() {
  const users = trpc.users.list.useQuery();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  // Looked up from the query so the sheet reflects refetched data
  const selectedUser = users.data?.find((user) => user.id === selectedId) ?? null;

  if (users.error) {
    return <ErrorAlert error={users.error} />;
  }

  return (
    <>
      <DataTable
        columns={columns}
        data={users.data}
        isLoading={users.isPending}
        searchPlaceholder="Search by name, email or role…"
        onRowClick={(user) => {
          setSelectedId(user.id);
          setSheetOpen(true);
        }}
      />
      <UserSheet user={selectedUser} open={sheetOpen} onOpenChange={setSheetOpen} />
    </>
  );
}
