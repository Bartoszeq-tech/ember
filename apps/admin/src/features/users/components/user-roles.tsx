"use client";

import { GlobeIcon, TrophyIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { usePermission } from "@/features/access/hooks/use-permissions";
import { RoleBadge } from "@/features/roles/components/role-badge";
import { formatRelative } from "@/lib/format";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { UserDetail } from "@/trpc/types";
import { AssignRoleForm } from "./assign-role-form";
import { useUser } from "./user-boundary";

type Assignment = UserDetail["roles"][number];

type ScopeGroup = { key: string; label: string; tournament: boolean; roles: Assignment[] };

function groupByScope(roles: Assignment[]): ScopeGroup[] {
  const groups = new Map<string, ScopeGroup>();
  groups.set("instance", { key: "instance", label: "Instance-wide", tournament: false, roles: [] });

  for (const role of roles) {
    const key = role.tournament?.id ?? "instance";
    if (!groups.has(key)) {
      groups.set(key, { key, label: role.tournament!.name, tournament: true, roles: [] });
    }
    groups.get(key)!.roles.push(role);
  }

  return [...groups.values()].filter((group) => group.roles.length > 0);
}

function AssignmentRow({ role, userName, canManage }: { role: Assignment; userName: string; canManage: boolean }) {
  const utils = trpc.useUtils();
  const unassign = trpc.roles.unassign.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.users.invalidate(),
        utils.roles.list.invalidate(),
        utils.me.permissions.invalidate(),
      ]);
      toast.success(`Removed “${role.name}” from ${userName}`);
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not remove the role")),
  });

  return (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <RoleBadge role={role} />
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground" title={new Date(role.assignedAt).toLocaleString()}>
          Assigned {formatRelative(new Date(role.assignedAt))}
        </span>
        {canManage && (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={`Remove ${role.name}${role.tournament ? ` in ${role.tournament.name}` : ""}`}
            disabled={unassign.isPending}
            onClick={() => unassign.mutate({ assignmentId: role.assignmentId })}
          >
            {unassign.isPending ? <Spinner /> : <XIcon />}
          </Button>
        )}
      </div>
    </li>
  );
}

export function UserRoles() {
  const user = useUser();
  const { allowed: canManage } = usePermission("roles.manage");
  const groups = groupByScope(user.roles);

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Assigned roles</CardTitle>
          <CardDescription>
            Instance-wide roles apply everywhere. Tournament roles only grant their tournament permissions there.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          {groups.length === 0 && <p className="text-sm text-muted-foreground">No roles assigned.</p>}
          {groups.map((group) => (
            <section key={group.key} className="grid gap-1">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {group.tournament ? <TrophyIcon className="size-3.5" /> : <GlobeIcon className="size-3.5" />}
                {group.label}
              </h3>
              <ul className="divide-y">
                {group.roles.map((role) => (
                  <AssignmentRow key={role.assignmentId} role={role} userName={user.name} canManage={canManage} />
                ))}
              </ul>
            </section>
          ))}
        </CardContent>
      </Card>

      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle>Assign a role</CardTitle>
            <CardDescription>Pick a role and where it applies.</CardDescription>
          </CardHeader>
          <CardContent>
            <AssignRoleForm user={user} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
