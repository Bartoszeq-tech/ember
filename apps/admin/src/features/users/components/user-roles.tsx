"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { usePermission } from "@/features/access/hooks/use-permissions";
import { RoleChecklist, type RoleGrant } from "@/features/roles/components/role-checklist";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { UserDetail } from "@/trpc/types";
import { useUser } from "./user-boundary";

const grantKey = (grant: RoleGrant) => `${grant.roleId}:${grant.tournamentId ?? "instance"}`;

function toGrants(user: UserDetail) {
  return user.roles.map((role) => ({
    roleId: role.roleId,
    tournamentId: role.tournament?.id ?? null,
    assignmentId: role.assignmentId,
  }));
}

function UserRolesEditor({ user, canManage }: { user: UserDetail; canManage: boolean }) {
  const utils = trpc.useUtils();
  const current = toGrants(user);
  const [draft, setDraft] = useState<RoleGrant[]>(current);
  const [resets, setResets] = useState(0);

  const draftKeys = new Set(draft.map(grantKey));
  const currentKeys = new Set(current.map(grantKey));
  const added = draft.filter((grant) => !currentKeys.has(grantKey(grant)));
  const removed = current.filter((grant) => !draftKeys.has(grantKey(grant)));
  const dirty = added.length > 0 || removed.length > 0;

  const assign = trpc.roles.assign.useMutation();
  const unassign = trpc.roles.unassign.useMutation();
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await Promise.all([
        ...removed.map((grant) => unassign.mutateAsync({ assignmentId: grant.assignmentId })),
        ...added.map((grant) =>
          assign.mutateAsync({ userId: user.id, roleId: grant.roleId, tournamentId: grant.tournamentId ?? undefined }),
        ),
      ]);
      toast.success(`Updated ${user.name}'s roles`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update the roles"));
    } finally {
      await Promise.all([utils.users.invalidate(), utils.roles.list.invalidate(), utils.me.permissions.invalidate()]);
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Roles</CardTitle>
        <CardDescription>
          {canManage
            ? "Tick a role to grant it everywhere, or limit it to specific tournaments."
            : "What this user can do, and where."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <RoleChecklist key={resets} value={draft} onChange={setDraft} disabled={saving} readOnly={!canManage} />
      </CardContent>
      {canManage && (
        <CardFooter className="justify-end gap-2 border-t">
          <Button
            variant="outline"
            disabled={!dirty || saving}
            onClick={() => {
              setDraft(current);
              setResets((count) => count + 1);
            }}
          >
            Reset
          </Button>
          <Button disabled={!dirty || saving} onClick={save}>
            {saving && <Spinner />}
            Save changes
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

export function UserRoles() {
  const user = useUser();
  const { allowed: canManage } = usePermission("roles.manage");

  // Remount on every server change so the draft starts from what's actually saved
  const version = user.roles.map((role) => role.assignmentId).join(",");
  return <UserRolesEditor key={version} user={user} canManage={canManage} />;
}
