import { AtSignIcon, CalendarIcon, LanguagesIcon, MailIcon } from "lucide-react";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { SessionUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils";
import { LanguageSelect } from "./language-select";
import { SettingRow } from "./setting-row";

const memberSinceFormat = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" });

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm sm:col-span-2">{children}</dd>
    </div>
  );
}

function EmailStatus({ verified }: { verified?: boolean }) {
  if (verified !== false) {
    return null;
  }
  return <Badge variant="destructive">Unverified</Badge>;
}

function ProfileHero({ user }: { user: SessionUser }) {
  const memberSince = user.createdAt ? memberSinceFormat.format(new Date(user.createdAt)) : null;

  return (
    <Card className="pt-0">
      {/* Decorative banner the avatar overlaps */}
      <div
        aria-hidden
        className="h-24 bg-linear-to-br from-primary/35 via-primary/10 to-transparent bg-muted sm:h-28"
      />
      <CardContent className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end sm:gap-5">
        <UserAvatar
          user={user}
          className="size-24 rounded-2xl ring-4 ring-card after:rounded-2xl sm:size-28"
          fallbackClassName="rounded-2xl font-heading text-3xl font-semibold"
        />
        <div className="grid min-w-0 gap-1.5 sm:pb-1">
          <h2 className="truncate text-xl font-semibold leading-tight">{user.name}</h2>
          {/* One line tall: anything that doesn't fit wraps onto a hidden second line instead of squeezing */}
          <div className="flex h-5 flex-wrap items-center gap-x-4 overflow-hidden text-sm text-muted-foreground">
            {user.username && (
              <span className="flex min-w-0 items-center gap-1.5">
                <AtSignIcon className="size-3.5 shrink-0" />
                <span className="truncate">{user.username}</span>
              </span>
            )}
            {/* Leading the line it truncates; after the username it would rather wrap out of sight */}
            <span className={cn("flex items-center gap-1.5", user.username ? "shrink-0" : "min-w-0")}>
              <MailIcon className="size-3.5 shrink-0" />
              <span className="truncate">{user.email}</span>
            </span>
            {memberSince && (
              <span className="flex shrink-0 items-center gap-1.5">
                <CalendarIcon className="size-3.5 shrink-0" />
                Joined {memberSince}
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function ProfileOverview({ user }: { user: SessionUser }) {
  return (
    <div className="grid gap-6">
      <ProfileHero user={user} />

      <Card>
        <CardHeader>
          <CardTitle>Profile details</CardTitle>
          <CardDescription>How you appear to other admins on the platform.</CardDescription>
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
                <EmailStatus verified={user.emailVerified} />
              </span>
            </DetailRow>
            <DetailRow label="User ID">
              <code className="font-mono text-xs break-all text-muted-foreground">{user.id}</code>
            </DetailRow>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Preferences</CardTitle>
          <CardDescription>How the admin panel looks and reads for you.</CardDescription>
        </CardHeader>
        <CardContent>
          <SettingRow
            icon={LanguagesIcon}
            title="Language"
            description="Used for the admin panel. Untranslated text shows in English."
            action={<LanguageSelect />}
          />
        </CardContent>
      </Card>
    </div>
  );
}
