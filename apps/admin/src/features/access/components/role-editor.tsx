"use client";

import { useState } from "react";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { ALL_PERMISSIONS, roleInput, type RoleInput } from "@anymatch/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon, LockIcon, SearchIcon, Trash2Icon, UsersIcon } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorAlert } from "@/components/shared/error-alert";
import { FormInput } from "@/components/shared/form-input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { usePermission } from "@/features/access/hooks/use-permission";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import { hasErrorCode } from "@/trpc/errors";
import type { RouterOutputs } from "@/trpc/types";
import { roleColorKeys, roleColors, type RoleColor } from "../role-colors";
import { DeleteRoleDialog } from "./delete-role-dialog";
import { PermissionPicker, type PermissionScopeFilter } from "./permission-picker";
import { RoleBadge } from "./role-badge";

export type RoleRow = RouterOutputs["roles"]["list"][number];

export const rolesPath = "/roles";

export function rolePath(id: string) {
  return `${rolesPath}/${id}`;
}

const FORM_ID = "role-form";

const emptyValues: RoleInput = { name: "", description: "", color: "slate", permissions: [] };

const scopeItems: { value: PermissionScopeFilter; label: string }[] = [
  { value: "all", label: "All scopes" },
  { value: "instance", label: "Instance" },
  { value: "tournament", label: "Tournament" },
];

function valuesFor(role: RoleRow | null): RoleInput {
  return role
    ? { name: role.name, description: role.description, color: role.color, permissions: role.permissions }
    : emptyValues;
}

// Loads the role for the edit page; without an id it renders the create form
export function RoleEditor({ roleId }: { roleId?: string }) {
  const role = trpc.roles.byId.useQuery({ id: roleId ?? "" }, { enabled: roleId !== undefined, retry: false });

  if (roleId === undefined) {
    return <RoleForm role={null} />;
  }

  if (role.error) {
    if (hasErrorCode(role.error, "NOT_FOUND")) {
      notFound();
    }
    return (
      <>
        <PageHeader title="Edit role" />
        <ErrorAlert error={role.error} />
      </>
    );
  }

  if (role.isPending) {
    return (
      <>
        <Skeleton className="h-10 w-64" />
        <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <Skeleton className="h-96" />
          <Skeleton className="h-[32rem]" />
        </div>
      </>
    );
  }

  return <RoleForm role={role.data} />;
}

function RoleForm({ role }: { role: RoleRow | null }) {
  const isEditing = role !== null;
  const router = useRouter();
  const utils = trpc.useUtils();
  const groups = trpc.roles.permissionGroups.useQuery();
  const { allowed: canManage, isLoading: permissionLoading } = usePermission("roles.manage");
  const readOnly = role?.system === true || (!permissionLoading && !canManage);

  const [search, setSearch] = useState("");
  const [scope, setScope] = useState<PermissionScopeFilter>("all");

  const form = useForm<RoleInput>({
    resolver: zodResolver(roleInput),
    values: valuesFor(role),
  });
  const [name, color, permissions] = useWatch({ control: form.control, name: ["name", "color", "permissions"] });

  async function onSaved(message: string, id: string) {
    await Promise.all([
      utils.roles.list.invalidate(),
      utils.roles.byId.invalidate({ id }),
      utils.users.list.invalidate(),
    ]);
    toast.success(message);
    router.push(rolesPath);
  }

  const createRole = trpc.roles.create.useMutation({
    onSuccess: (created, input) => onSaved(`Created “${input.name}”`, created.id),
  });
  const updateRole = trpc.roles.update.useMutation({
    onSuccess: (_, input) => onSaved(`Saved “${input.name}”`, role!.id),
  });
  const mutation = isEditing ? updateRole : createRole;

  function onSubmit(values: RoleInput) {
    if (role) {
      updateRole.mutate({ id: role.id, ...values });
    } else {
      createRole.mutate(values);
    }
  }

  const totalPermissions = groups.data?.reduce((sum, group) => sum + group.permissions.length, 0);
  const selectedSummary = permissions.includes(ALL_PERMISSIONS)
    ? "Full access"
    : `${permissions.length}${totalPermissions === undefined ? "" : ` of ${totalPermissions}`} selected`;

  return (
    <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      <PageHeader
        title={isEditing ? role.name : "New role"}
        description="A role is a set of permissions. Whether it applies to the whole instance or one tournament is chosen when you assign it."
      />

      {role?.system && (
        <Alert>
          <LockIcon />
          <AlertTitle>Built-in role</AlertTitle>
          <AlertDescription>This role is managed by the system and can&apos;t be changed.</AlertDescription>
        </Alert>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        {/* Sticky so Save stays in reach while scrolling a long permission list */}
        <div className="grid gap-6 lg:sticky lg:top-20">
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
              <CardDescription>How the role appears across the admin panel.</CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                {mutation.error && <ErrorAlert error={mutation.error} />}

                <div className="flex min-h-14 items-center justify-center rounded-lg border border-dashed bg-muted/30 p-3">
                  <RoleBadge role={{ name: name.trim() || "Role name", color }} />
                </div>

                <FormInput
                  control={form.control}
                  name="name"
                  label="Name"
                  placeholder="Referee"
                  autoComplete="off"
                  disabled={readOnly}
                />
                <FormInput
                  control={form.control}
                  name="description"
                  label="Description"
                  placeholder="Reports match results and resolves disputes"
                  autoComplete="off"
                  disabled={readOnly}
                />
                <Controller
                  control={form.control}
                  name="color"
                  render={({ field }) => <ColorPicker value={field.value} onChange={field.onChange} disabled={readOnly} />}
                />

                {isEditing && (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <UsersIcon className="size-3.5" />
                    Held by {role.memberCount} {role.memberCount === 1 ? "user" : "users"}
                  </p>
                )}
              </FieldGroup>
            </CardContent>
            <CardFooter className="justify-end gap-2 border-t">
              <Button variant="outline" nativeButton={false} render={<Link href={rolesPath} />}>
                {readOnly ? "Back" : "Cancel"}
              </Button>
              {!readOnly && (
                <Button type="submit" disabled={mutation.isPending || (isEditing && !form.formState.isDirty)}>
                  {mutation.isPending && <Spinner />}
                  {isEditing ? "Save changes" : "Create role"}
                </Button>
              )}
            </CardFooter>
          </Card>

          {isEditing && !readOnly && <DeleteRoleCard role={role} />}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Permissions</CardTitle>
            <CardDescription>
              Grouped by module. Tournament permissions only take effect inside the tournament the role is assigned to.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search permissions…"
                  aria-label="Search permissions"
                  className="pl-8"
                />
              </div>
              <Select
                items={scopeItems}
                value={scope}
                onValueChange={(value) => setScope((value as PermissionScopeFilter | null) ?? "all")}
              >
                <SelectTrigger className="w-full sm:w-40" aria-label="Filter by scope">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {scopeItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span className="shrink-0 text-sm text-muted-foreground tabular-nums sm:pl-2">{selectedSummary}</span>
            </div>

            <Controller
              control={form.control}
              name="permissions"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <PermissionPicker
                    groups={groups.data}
                    value={field.value}
                    onChange={field.onChange}
                    disabled={readOnly}
                    search={search}
                    scope={scope}
                  />
                  {groups.error && <ErrorAlert error={groups.error} />}
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          </CardContent>
        </Card>
      </div>
    </form>
  );
}

type ColorPickerProps = {
  value: RoleColor;
  onChange: (color: RoleColor) => void;
  disabled?: boolean;
};

function ColorPicker({ value, onChange, disabled = false }: ColorPickerProps) {
  return (
    <Field data-disabled={disabled || undefined}>
      <FieldLabel id="role-color-label">Color</FieldLabel>
      <div role="radiogroup" aria-labelledby="role-color-label" className="flex flex-wrap gap-2">
        {roleColorKeys.map((color) => {
          const checked = color === value;
          return (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={roleColors[color].label}
              title={roleColors[color].label}
              disabled={disabled}
              onClick={() => onChange(color)}
              className={cn(
                "flex size-7 items-center justify-center rounded-full text-white ring-offset-2 ring-offset-card transition-shadow outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
                roleColors[color].swatch,
                checked && "ring-2 ring-foreground/70",
              )}
            >
              {checked && <CheckIcon className="size-3.5" />}
            </button>
          );
        })}
      </div>
    </Field>
  );
}

function DeleteRoleCard({ role }: { role: RoleRow }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <Card className="ring-destructive/30">
      <CardHeader>
        <CardTitle>Delete role</CardTitle>
        <CardDescription>
          Removes the role and takes it away from every user who holds it, in every tournament.
        </CardDescription>
      </CardHeader>
      <CardFooter className="justify-end border-t">
        <Button type="button" variant="destructive" onClick={() => setOpen(true)}>
          <Trash2Icon />
          Delete role
        </Button>
      </CardFooter>
      <DeleteRoleDialog role={role} open={open} onOpenChange={setOpen} onDeleted={() => router.push(rolesPath)} />
    </Card>
  );
}
