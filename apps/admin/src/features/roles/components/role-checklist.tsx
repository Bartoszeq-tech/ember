"use client";

import { ErrorAlert } from "@/components/shared/error-alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import type { Role } from "@/trpc/types";
import { RoleBadge } from "./role-badge";

type RoleChecklistProps = {
  // Ids of the selected roles
  value: string[];
  onChange?: (roleIds: string[]) => void;
  disabled?: boolean;
  readOnly?: boolean;
};

type RoleRowProps = {
  role: Role;
  checked: boolean;
  disabled: boolean;
  readOnly: boolean;
  onChange: (checked: boolean) => void;
};

function RoleRow({ role, checked, disabled, readOnly, onChange }: RoleRowProps) {
  const checkboxId = `role-${role.id}`;

  return (
    <li className="flex items-start gap-3 py-3.5">
      {!readOnly && (
        <Checkbox
          id={checkboxId}
          className="mt-0.5"
          checked={checked}
          disabled={disabled}
          onCheckedChange={(next) => onChange(next)}
        />
      )}
      <label htmlFor={readOnly ? undefined : checkboxId} className={cn("grid min-w-0 flex-1 gap-1", !readOnly && "cursor-pointer")}>
        <span className="flex flex-wrap items-center gap-1.5">
          <RoleBadge role={role} />
        </span>
        {role.description && <span className="text-sm text-muted-foreground">{role.description}</span>}
      </label>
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

  if (roles.error) {
    return <ErrorAlert error={roles.error} />;
  }

  if (!roles.data) {
    return (
      <ul className="divide-y">
        {Array.from({ length: 3 }, (_, index) => (
          <RoleRowSkeleton key={index} />
        ))}
      </ul>
    );
  }

  const selected = new Set(value);
  const visible = readOnly ? roles.data.filter((role) => selected.has(role.id)) : roles.data;
  if (visible.length === 0) {
    return <p className="text-sm text-muted-foreground">{readOnly ? "No roles assigned." : "No roles exist yet."}</p>;
  }

  return (
    <ul className="divide-y">
      {visible.map((role) => (
        <RoleRow
          key={role.id}
          role={role}
          checked={selected.has(role.id)}
          disabled={disabled}
          readOnly={readOnly}
          onChange={(checked) =>
            onChange?.(checked ? [...value, role.id] : value.filter((roleId) => roleId !== role.id))
          }
        />
      ))}
    </ul>
  );
}
