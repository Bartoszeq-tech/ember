"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { EyeIcon, LockIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { DataTable, DataTableSortHeader } from "@/components/shared/data-table";
import { ErrorAlert } from "@/components/shared/error-alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { usePermission } from "@/features/access/hooks/use-permission";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import { ALL_PERMISSIONS, ScopeBadge, type PermissionGroup } from "./permission-picker";
import { RoleBadge } from "./role-badge";
import { rolePath, rolesPath, type RoleRow } from "./role-editor";

// How many of each group's permissions the role grants, skipping groups it doesn't touch
function summarize(role: RoleRow, groups: PermissionGroup[]) {
  const granted = new Set(role.permissions);
  const fullAccess = granted.has(ALL_PERMISSIONS);

  const perGroup = groups.flatMap((group) => {
    const permissions = group.permissions.filter((permission) => fullAccess || granted.has(permission.key));
    return permissions.length ? [{ group, permissions }] : [];
  });
  const permissions = perGroup.flatMap((entry) => entry.permissions);

  return {
    fullAccess,
    perGroup,
    count: permissions.length,
    hasInstance: permissions.some((permission) => !permission.tournamentScoped),
    hasTournament: permissions.some((permission) => permission.tournamentScoped),
  };
}

type RoleActionsProps = {
  role: RoleRow;
  canManage: boolean;
  onDelete: (role: RoleRow) => void;
};

function RoleActions({ role, canManage, onDelete }: RoleActionsProps) {
  const editable = canManage && !role.system;

  return (
    // Keeps clicks and Enter on the menu from also opening the row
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
  onDelete: (role: RoleRow) => void,
): ColumnDef<RoleRow>[] {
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
                  // Hovering or focusing the icon shouldn't also open the row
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
      id: "permissions",
      accessorFn: (role) => summarize(role, groups).perGroup.map((entry) => entry.group.label).join(" "),
      sortingFn: (a, b) => {
        const count = (role: RoleRow) => {
          const summary = summarize(role, groups);
          return summary.fullAccess ? Infinity : summary.count;
        };
        return count(a.original) - count(b.original);
      },
      header: ({ column }) => <DataTableSortHeader column={column} title="Permissions" />,
      meta: { className: "whitespace-normal" },
      cell: ({ row }) => {
        const summary = summarize(row.original, groups);
        if (summary.fullAccess) {
          return <Badge>Full access</Badge>;
        }
        if (summary.perGroup.length === 0) {
          return <span className="text-sm text-muted-foreground">None</span>;
        }
        return (
          <div className="flex flex-wrap gap-1.5">
            {summary.perGroup.map(({ group, permissions }) => (
              <Badge
                key={group.key}
                variant="secondary"
                title={permissions.map((permission) => permission.key).join(", ")}
              >
                {group.label}
                <span className="text-muted-foreground tabular-nums">
                  {permissions.length}/{group.permissions.length}
                </span>
              </Badge>
            ))}
          </div>
        );
      },
    },
    {
      id: "scope",
      header: "Applies to",
      enableSorting: false,
      cell: ({ row }) => {
        const summary = summarize(row.original, groups);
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

type DeleteRoleDialogProps = {
  role: RoleRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function DeleteRoleDialog({ role, open, onOpenChange }: DeleteRoleDialogProps) {
  const utils = trpc.useUtils();
  const deleteRole = trpc.roles.delete.useMutation({
    onSuccess: async () => {
      await Promise.all([utils.roles.list.invalidate(), utils.users.list.invalidate()]);
      toast.success(`Deleted “${role?.name}”`);
      onOpenChange(false);
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not delete the role")),
  });

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{role?.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {role?.memberCount
              ? `${role.memberCount} ${role.memberCount === 1 ? "user loses" : "users lose"} this role everywhere it was assigned. This can't be undone.`
              : "Nobody holds this role. This can't be undone."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={deleteRole.isPending}
            onClick={() => role && deleteRole.mutate({ id: role.id })}
          >
            {deleteRole.isPending && <Spinner />}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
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

  // The role is kept after closing so the dialog doesn't go blank mid-animation
  const [deleting, setDeleting] = useState<RoleRow | null>(null);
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
        searchPlaceholder="Search by name or module…"
        onRowClick={(role) => router.push(rolePath(role.id))}
      />
      <DeleteRoleDialog role={deleting} open={deleteOpen} onOpenChange={setDeleteOpen} />
    </>
  );
}
