"use client";

import Link from "next/link";
import { BanIcon, KeyRoundIcon, LogOutIcon, MailIcon, PencilIcon, Trash2Icon, type LucideIcon } from "lucide-react";
import { SettingRow } from "@/components/shared/setting-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { userPath } from "@/config/navigation";
import { RoleBadge } from "@/features/roles/components/role-badge";
import { useUser } from "./user-boundary";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "long" });

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm sm:col-span-2">{children}</dd>
    </div>
  );
}

// Admin actions that aren't wired up yet, shown so the page has a place for them
function SoonButton({ label, icon: Icon, destructive = false }: { label: string; icon: LucideIcon; destructive?: boolean }) {
  return (
    <Button variant={destructive ? "destructive" : "outline"} size="sm" disabled>
      <Icon />
      {label}
      <Badge variant="secondary" className="normal-case">
        Soon
      </Badge>
    </Button>
  );
}

export function UserOverview() {
  const user = useUser();

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Profile details</CardTitle>
          <CardDescription>How this user appears across the admin panel.</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="divide-y">
            <DetailRow label="Display name">{user.name}</DetailRow>
            <DetailRow label="Username">
              {user.username ? (
                <span className="font-mono text-xs">@{user.username}</span>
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
            <DetailRow label="Two-factor">
              {user.twoFactorEnabled ? (
                <Badge variant="secondary">Enabled</Badge>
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

      <Card>
        <CardHeader>
          <CardTitle>Roles</CardTitle>
          <CardDescription>
            {user.roles.length === 0
              ? "No roles yet, so this user can sign in but can't do anything."
              : "What this user can do, instance-wide or per tournament."}
          </CardDescription>
          <CardAction>
            <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`${userPath(user.id)}/roles`} />}>
              Manage
            </Button>
          </CardAction>
        </CardHeader>
        {user.roles.length > 0 && (
          <CardContent className="flex flex-wrap gap-1.5">
            {user.roles.map((role) => (
              <RoleBadge key={role.assignmentId} role={role} scope={role.tournament?.name ?? "Instance"} />
            ))}
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>Help this user get back into their account.</CardDescription>
        </CardHeader>
        <CardContent className="divide-y">
          <SettingRow
            icon={MailIcon}
            title="Email address"
            description="Change the address they sign in with and receive mail at."
            action={<SoonButton label="Change" icon={PencilIcon} />}
          />
          <SettingRow
            icon={KeyRoundIcon}
            title="Password"
            description="Email them a link to choose a new password."
            action={<SoonButton label="Send reset" icon={KeyRoundIcon} />}
          />
          <SettingRow
            icon={LogOutIcon}
            title="Sessions"
            description="Sign them out on every device."
            action={<SoonButton label="Sign out all" icon={LogOutIcon} />}
          />
        </CardContent>
      </Card>

      <Card className="ring-destructive/30">
        <CardHeader>
          <CardTitle>Danger zone</CardTitle>
          <CardDescription>Actions that lock this user out.</CardDescription>
        </CardHeader>
        <CardContent className="divide-y">
          <SettingRow
            icon={BanIcon}
            title="Suspend account"
            description="Block sign-in and end their sessions, keeping roles and history."
            action={<SoonButton label="Suspend" icon={BanIcon} destructive />}
          />
          <SettingRow
            icon={Trash2Icon}
            title="Delete user"
            description="Remove the account and all of its role assignments for good."
            action={<SoonButton label="Delete" icon={Trash2Icon} destructive />}
          />
        </CardContent>
      </Card>
    </div>
  );
}
