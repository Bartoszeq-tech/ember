"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { usePermission } from "@/features/access/hooks/use-permissions";
import { RoleChecklist } from "@/features/roles/components/role-checklist";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { UserDetail } from "@/trpc/types";
import { useUser } from "./user-boundary";


function UserRolesEditor({ user, canManage }: { user: UserDetail; canManage: boolean }) {
  const utils = trpc.useUtils();
  const current = user.roles.map((role) => role.roleId);
  const [draft, setDraft] = useState<string[]>(current);
  const [resets, setResets] = useState(0);

  const added = draft.filter((roleId) => !current.includes(roleId));
  const removed = user.roles.filter((role) => !draft.includes(role.roleId));
  const dirty = added.length > 0 || removed.length > 0;

  const assign = trpc.roles.assign.useMutation();
  const unassign = trpc.roles.unassign.useMutation();
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await Promise.all([
        ...removed.map((role) => unassign.mutateAsync({ assignmentId: role.assignmentId })),
        ...added.map((roleId) => assign.mutateAsync({ userId: user.id, roleId })),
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
          {canManage ? "Tick the roles this user should have." : "What this user can do."}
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
