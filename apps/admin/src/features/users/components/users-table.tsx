"use client";

import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { DataTable, DataTableSortHeader } from "@/components/shared/data-table";
import { ErrorAlert } from "@/components/shared/error-alert";
import { UserAvatar } from "@/components/shared/user-avatar";
import { userPath } from "@/config/navigation";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { RoleBadge } from "@/features/roles/components/role-badge";
import { roleColors } from "@/features/roles/role-colors";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import type { RouterOutputs } from "@/trpc/types";

type UserRow = RouterOutputs["users"]["list"][number];
type UserRole = UserRow["roles"][number];

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" });

const MAX_VISIBLE_ROLES = 2;
const SUMMARY_THRESHOLD = 6;
const MAX_SWATCHES = 4;

function scopeOf(role: UserRole) {
  return role.tournament?.name ?? "Instance";
}

function RoleListPopover({ roles, title, children }: { roles: UserRole[]; title: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
      <Popover>
        <PopoverTrigger
          render={<button type="button" />}
          className="inline-flex cursor-pointer rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {children}
        </PopoverTrigger>
        <PopoverContent className="grid gap-2">
          <PopoverTitle>{title}</PopoverTitle>
          <div className="flex flex-wrap gap-1.5">
            {roles.map((role) => (
              <RoleBadge key={role.assignmentId} role={role} scope={scopeOf(role)} />
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </span>
  );
}

function RolesCell({ roles }: { roles: UserRole[] }) {
  if (roles.length === 0) {
    return <span className="text-sm text-muted-foreground">No roles</span>;
  }

  if (roles.length >= SUMMARY_THRESHOLD) {
    const colors = [...new Set(roles.map((role) => role.color))].slice(0, MAX_SWATCHES);
    return (
      <RoleListPopover roles={roles} title={`${roles.length} roles`}>
        <Badge variant="outline" className="gap-2 hover:bg-muted">
          <span aria-hidden className="flex -space-x-0.5">
            {colors.map((color) => (
              <span key={color} className={cn("size-2 rounded-full ring-2 ring-background", roleColors[color].swatch)} />
            ))}
          </span>
          {roles.length} roles
        </Badge>
      </RoleListPopover>
    );
  }

  const shown = roles.slice(0, MAX_VISIBLE_ROLES);
  const hidden = roles.slice(MAX_VISIBLE_ROLES);
  return (
    <div className="flex items-center gap-1.5">
      {shown.map((role) => (
        <RoleBadge key={role.assignmentId} role={role} scope={scopeOf(role)} />
      ))}
      {hidden.length > 0 && (
        <RoleListPopover roles={hidden} title={`${hidden.length} more roles`}>
          <Badge variant="outline" className="text-muted-foreground hover:bg-muted">
            +{hidden.length}
          </Badge>
        </RoleListPopover>
      )}
    </div>
  );
}

const columns: ColumnDef<UserRow>[] = [
  {
    id: "user",
    accessorFn: (user) => `${user.name} ${user.email}`,
    sortingFn: (a, b) => a.original.name.localeCompare(b.original.name),
    header: ({ column }) => <DataTableSortHeader column={column} title="User" />,
    meta: { className: "max-w-72" },
    cell: ({ row }) => {
      const user = row.original;
      return (
        <div className="flex items-center gap-3">
          <UserAvatar user={user} />
          <div className="grid min-w-0 leading-tight">
            <span className="truncate font-medium">{user.name}</span>
            <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              <span className="truncate">{user.email}</span>
              {!user.emailVerified && <span className="shrink-0 text-destructive">· Unverified</span>}
              {user.suspended && <span className="shrink-0 text-destructive">· Suspended</span>}
            </span>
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
    cell: ({ row }) => <RolesCell roles={row.original.roles} />,
  },
  {
    id: "twoFactor",
    accessorFn: (user) => (user.twoFactorEnabled ? "2FA enabled" : "2FA off"),
    sortingFn: (a, b) => Number(a.original.twoFactorEnabled) - Number(b.original.twoFactorEnabled),
    header: ({ column }) => <DataTableSortHeader column={column} title="2FA" />,
    meta: { className: "hidden lg:table-cell" },
    cell: ({ row }) =>
      row.original.twoFactorEnabled ? (
        <Badge variant="success">Enabled</Badge>
      ) : (
        <span className="text-sm text-muted-foreground">Off</span>
      ),
  },
  {
    id: "joined",
    accessorFn: (user) => dateFormat.format(new Date(user.createdAt)),
    sortingFn: (a, b) => new Date(a.original.createdAt).getTime() - new Date(b.original.createdAt).getTime(),
    header: ({ column }) => <DataTableSortHeader column={column} title="Joined" />,
    meta: { className: "hidden xl:table-cell" },
    cell: ({ row }) => <span className="text-sm">{dateFormat.format(new Date(row.original.createdAt))}</span>,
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
