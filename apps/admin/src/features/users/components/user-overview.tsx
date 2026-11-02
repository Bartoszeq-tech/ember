"use client";

import Link from "next/link";
import { BanIcon, PencilIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { userPath } from "@/config/navigation";
import { usePermission, usePermissions } from "@/features/access/hooks/use-permissions";
import { RoleBadge } from "@/features/roles/components/role-badge";
import { userHandle } from "@/lib/users";
import type { UserDetail } from "@/trpc/types";
import { useUser } from "./user-boundary";
import { UserRoleList } from "./user-role-list";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "long" });

function SuspendedBadge({ reason }: { reason: string | null }) {
  const badge = <Badge variant="destructive">Suspended</Badge>;
  if (!reason) {
    return badge;
  }
  return (
    <Tooltip>
      <TooltipTrigger
        render={<span tabIndex={0} />}
        className="inline-flex cursor-help rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {badge}
      </TooltipTrigger>
      <TooltipContent className="max-w-72 break-words">
        <span className="font-medium">Reason:</span> {reason}
      </TooltipContent>
    </Tooltip>
  );
}

function SuspendedNotice({ suspended }: { suspended: NonNullable<UserDetail["suspended"]> }) {
  return (
    <div role="status" className="flex gap-3.5 rounded-xl border border-destructive/25 bg-destructive/5 p-4 dark:bg-destructive/10">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive ring-1 ring-destructive/20 [&_svg]:size-4.5">
        <BanIcon />
      </span>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <p className="text-sm font-medium text-destructive">Account suspended</p>
        <p className="text-xs text-muted-foreground">
          {suspended.at && `Since ${dateFormat.format(new Date(suspended.at))} · `}They can&apos;t sign in until reactivated.
        </p>
      </div>
    </div>
  );
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm sm:col-span-2">{children}</dd>
    </div>
  );
}

function RolesCard({ user }: { user: UserDetail }) {
  const { can } = usePermissions();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Roles</CardTitle>
        <CardDescription>
          {user.roles.length === 0
            ? "No roles yet, so this user can sign in but can't do anything."
            : "What this user can do, and where."}
        </CardDescription>
        <CardAction>
          <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`${userPath(user.id)}/roles`} />}>
            Manage
          </Button>
        </CardAction>
      </CardHeader>
      {user.roles.length > 0 && (
        <CardContent>
          {can("roles.view") ? (
            <UserRoleList assignments={user.roles} />
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {user.roles.map((role) => (
                <RoleBadge key={role.assignmentId} role={role} scope={role.tournament?.name ?? "Instance"} />
              ))}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

export function UserOverview() {
  const user = useUser();
  const handle = userHandle(user);
  const { allowed: canManage } = usePermission("users.manage");

  return (
    <div className="grid gap-6">
      {user.suspended && <SuspendedNotice suspended={user.suspended} />}

      <Card>
        <CardHeader>
          <CardTitle>Profile details</CardTitle>
          <CardDescription>How this user appears across the admin panel.</CardDescription>
          {canManage && (
            <CardAction>
              <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`${userPath(user.id)}/account`} />}>
                <PencilIcon />
                Edit
              </Button>
            </CardAction>
          )}
        </CardHeader>
        <CardContent>
          <dl className="divide-y">
            <DetailRow label="Display name">{user.name}</DetailRow>
            <DetailRow label="Username">
              {handle ? (
                <span className="font-mono text-xs">@{handle}</span>
              ) : (
                <span className="text-muted-foreground">Not set</span>
              )}
            </DetailRow>
            <DetailRow label="Email">
              <span className="flex flex-wrap items-center gap-2">
                <span className="truncate">{user.email}</span>
                {!user.emailVerified && <Badge variant="destructive">Unverified</Badge>}
              </span>
            </DetailRow>
            <DetailRow label="Status">
              {user.suspended ? (
                <SuspendedBadge reason={user.suspended.reason} />
              ) : (
                <span className="text-muted-foreground">Active</span>
              )}
            </DetailRow>
            <DetailRow label="Two-factor">
              {user.twoFactorEnabled ? (
                <Badge variant="success">On</Badge>
              ) : (
                <span className="text-muted-foreground">Off</span>
              )}
            </DetailRow>
            <DetailRow label="Joined">{dateFormat.format(new Date(user.createdAt))}</DetailRow>
            <DetailRow label="User ID">
              <code className="font-mono text-xs break-all text-muted-foreground">{user.id}</code>
            </DetailRow>
          </dl>
        </CardContent>
      </Card>

      <RolesCard user={user} />
    </div>
  );
}
