"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { EyeIcon, LockIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { DataTable, DataTableSortHeader } from "@/components/shared/data-table";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { rolePath, rolesPath } from "@/config/navigation";
import { usePermission } from "@/features/access/hooks/use-permissions";
import { trpc } from "@/trpc/client";
import type { PermissionGroup, Role } from "@/trpc/types";
import { summarizeRoleScope } from "../role-scope";
import { DeleteRoleDialog } from "./delete-role-dialog";
import { RoleBadge } from "./role-badge";
import { ScopeBadge } from "./scope-badge";

type RoleActionsProps = {
  role: Role;
  canManage: boolean;
  onDelete: (role: Role) => void;
};

function RoleActions({ role, canManage, onDelete }: RoleActionsProps) {
  const editable = canManage && !role.system;

  return (
    <div className="flex justify-end" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${role.name}`} />}>
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem render={<Link href={rolePath(role.id)} />}>
            {editable ? (
              <>
                <PencilIcon /> Edit
              </>
            ) : (
              <>
                <EyeIcon /> View
              </>
            )}
          </DropdownMenuItem>
          {editable && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => onDelete(role)}>
                <Trash2Icon /> Delete
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function buildColumns(
  groups: PermissionGroup[],
  canManage: boolean,
  onDelete: (role: Role) => void,
): ColumnDef<Role>[] {
  return [
    {
      id: "role",
      accessorFn: (role) => role.name,
      sortingFn: (a, b) => a.original.name.localeCompare(b.original.name),
      header: ({ column }) => <DataTableSortHeader column={column} title="Role" />,
      cell: ({ row }) => {
        const role = row.original;
        return (
          <span className="flex items-center gap-1.5">
            <RoleBadge role={role} />
            {role.system && (
              <Tooltip>
                <TooltipTrigger
                  render={<span tabIndex={0} />}
                  aria-label="Locked role"
                  className="rounded-sm text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  onClick={(event) => event.stopPropagation()}
                >
                  <LockIcon className="size-3.5" />
                </TooltipTrigger>
                <TooltipContent>Built-in role, it can&apos;t be edited or deleted</TooltipContent>
              </Tooltip>
            )}
          </span>
        );
      },
    },
    {
      id: "description",
      accessorKey: "description",
      header: "Description",
      enableSorting: false,
      meta: { className: "max-w-80 whitespace-normal" },
      cell: ({ row }) => (
        <span className="line-clamp-2 text-sm text-muted-foreground">{row.original.description || "—"}</span>
      ),
    },
    {
      id: "scope",
      header: "Applies to",
      enableSorting: false,
      cell: ({ row }) => {
        const summary = summarizeRoleScope(row.original, groups);
        return (
          <div className="flex flex-wrap gap-1.5">
            {summary.hasInstance && <ScopeBadge tournamentScoped={false} />}
            {summary.hasTournament && <ScopeBadge tournamentScoped />}
          </div>
        );
      },
    },
    {
      id: "users",
      accessorKey: "memberCount",
      header: ({ column }) => <DataTableSortHeader column={column} title="Users" />,
      cell: ({ row }) => <span className="tabular-nums">{row.original.memberCount}</span>,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      enableSorting: false,
      meta: { className: "w-12" },
      cell: ({ row }) => <RoleActions role={row.original} canManage={canManage} onDelete={onDelete} />,
    },
  ];
}

export function CreateRoleButton() {
  const { allowed } = usePermission("roles.manage");

  if (!allowed) {
    return null;
  }

  return (
    <Button nativeButton={false} render={<Link href={`${rolesPath}/new`} />}>
      <PlusIcon />
      New role
    </Button>
  );
}

export function RolesTable() {
  const router = useRouter();
  const roles = trpc.roles.list.useQuery();
  const groups = trpc.roles.permissionGroups.useQuery();
  const { allowed: canManage } = usePermission("roles.manage");

  const [deleting, setDeleting] = useState<Role | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const columns = useMemo(
    () =>
      buildColumns(groups.data ?? [], canManage, (role) => {
        setDeleting(role);
        setDeleteOpen(true);
      }),
    [groups.data, canManage],
  );

  const error = roles.error ?? groups.error;
  if (error) {
    return <ErrorAlert error={error} />;
  }

  return (
    <>
      <DataTable
        columns={columns}
        data={groups.data ? roles.data : undefined}
        isLoading={roles.isPending || groups.isPending}
        searchPlaceholder="Search by name…"
        onRowClick={(role) => router.push(rolePath(role.id))}
      />
      <DeleteRoleDialog role={deleting} open={deleteOpen} onOpenChange={setDeleteOpen} />
    </>
  );
}
