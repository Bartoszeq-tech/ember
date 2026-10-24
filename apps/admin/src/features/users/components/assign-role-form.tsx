"use client";

import { useMemo, useState } from "react";
import { ALL_PERMISSIONS } from "@anymatch/contracts";
import { PlusIcon, TriangleAlertIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { UserDetail } from "@/trpc/types";
import { RoleBadge } from "@/features/roles/components/role-badge";

// Select value for an instance-wide assignment; tournaments use their id
const INSTANCE = "instance";

function assignmentKey(roleId: string, tournamentId: string | null) {
  return `${roleId}:${tournamentId ?? INSTANCE}`;
}

export function AssignRoleForm({ user }: { user: Pick<UserDetail, "id" | "name" | "roles"> }) {
  const utils = trpc.useUtils();
  const roles = trpc.roles.list.useQuery();
  const tournaments = trpc.tournaments.list.useQuery();
  const groups = trpc.roles.permissionGroups.useQuery();

  const [roleId, setRoleId] = useState<string | null>(null);
  const [scope, setScope] = useState(INSTANCE);

  const assign = trpc.roles.assign.useMutation({
    onSuccess: async (_, input) => {
      await Promise.all([
        utils.users.invalidate(),
        utils.roles.list.invalidate(),
        utils.me.permissions.invalidate(),
      ]);
      const role = roles.data?.find((candidate) => candidate.id === input.roleId);
      toast.success(`Gave ${user.name} “${role?.name}”`);
      setRoleId(null);
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not assign the role")),
  });

  const tournamentScopedKeys = useMemo(
    () =>
      new Set(
        groups.data?.flatMap((group) =>
          group.permissions.filter((permission) => permission.tournamentScoped).map((permission) => permission.key),
        ),
      ),
    [groups.data],
  );

  const held = new Set(user.roles.map((role) => assignmentKey(role.roleId, role.tournament?.id ?? null)));
  const role = roles.data?.find((candidate) => candidate.id === roleId);
  const tournamentId = scope === INSTANCE ? null : scope;

  const alreadyHeld = role !== undefined && held.has(assignmentKey(role.id, tournamentId));
  // Instance-wide grants already reach every tournament, so a tournament copy adds nothing
  const coveredByInstance = role !== undefined && tournamentId !== null && held.has(assignmentKey(role.id, null));
  // Instance permissions are ignored inside a tournament assignment, see grantsPermission in the API
  const grantsNothingHere =
    role !== undefined &&
    tournamentId !== null &&
    groups.data !== undefined &&
    !role.permissions.includes(ALL_PERMISSIONS) &&
    !role.permissions.some((key) => tournamentScopedKeys.has(key));

  const warning = alreadyHeld
    ? `${user.name} already holds this role ${tournamentId ? "in this tournament" : "instance-wide"}.`
    : coveredByInstance
      ? "Already held instance-wide, which covers every tournament."
      : grantsNothingHere
        ? "This role has no tournament permissions, so it grants nothing inside a single tournament."
        : null;

  const roleItems = (roles.data ?? []).map((candidate) => ({ value: candidate.id, label: candidate.name }));
  const scopeItems = [
    { value: INSTANCE, label: "Instance-wide" },
    ...(tournaments.data ?? []).map((tournament) => ({ value: tournament.id, label: tournament.name })),
  ];

  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (role) {
          assign.mutate({ userId: user.id, roleId: role.id, tournamentId: tournamentId ?? undefined });
        }
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="assign-role">Role</FieldLabel>
          <Select items={roleItems} value={roleId} onValueChange={(value) => setRoleId(value as string | null)}>
            <SelectTrigger id="assign-role" className="w-full" disabled={roles.isPending}>
              <SelectValue placeholder="Pick a role" />
            </SelectTrigger>
            <SelectContent>
              {roles.data?.map((candidate) => (
                <SelectItem key={candidate.id} value={candidate.id}>
                  <RoleBadge role={candidate} />
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel htmlFor="assign-scope">Applies to</FieldLabel>
          <Select items={scopeItems} value={scope} onValueChange={(value) => setScope((value as string | null) ?? INSTANCE)}>
            <SelectTrigger id="assign-scope" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={INSTANCE}>Instance-wide</SelectItem>
              {tournaments.data && tournaments.data.length > 0 && (
                <>
                  <SelectSeparator />
                  <SelectGroup>
                    <SelectLabel>Tournaments</SelectLabel>
                    {tournaments.data.map((tournament) => (
                      <SelectItem key={tournament.id} value={tournament.id}>
                        {tournament.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </>
              )}
            </SelectContent>
          </Select>
        </Field>
      </div>

      {warning ? (
        <p className="flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-400">
          <TriangleAlertIcon className="mt-px size-3.5 shrink-0" />
          {warning}
        </p>
      ) : (
        <FieldDescription className="text-xs">
          Instance-wide roles apply everywhere; tournament roles only grant their tournament permissions there.
        </FieldDescription>
      )}

      <Button type="submit" size="sm" className="justify-self-end" disabled={!role || alreadyHeld || assign.isPending}>
        {assign.isPending ? <Spinner /> : <PlusIcon />}
        Assign role
      </Button>
    </form>
  );
}
