import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { UserAvatar } from "@/components/shared/user-avatar";
import { UserBadge } from "@/components/shared/user-badge";
import { userHandle } from "@/lib/users";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { I18nDemoCard } from "@/features/overview/components/i18n-demo-card";
import { LiveServerCard } from "@/features/overview/components/live-server-card";
import { RecentTournamentsCard } from "@/features/tournaments/components/recent-tournaments-card";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const session = await getSession();
  const user = session!.user;

  return (
    <>
      <PageHeader title={`Welcome back, ${user.name}`} description="Here's what's happening on your platform." />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentTournamentsCard />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Your account</CardTitle>
            <CardDescription>Signed in details</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-3">
            <UserAvatar user={user} className="size-10" />
            <div className="grid min-w-0 leading-tight">
              <span className="truncate font-medium">{user.name}</span>
              <span className="truncate text-sm text-muted-foreground">{user.email}</span>
              {userHandle(user) && <span className="truncate text-xs text-muted-foreground">@{userHandle(user)}</span>}
            </div>
          </CardContent>
        </Card>
      </div>

      <LiveServerCard />

      <I18nDemoCard name={user.name} />

      {/* Development preview for shared components */}
      <Card>
        <CardHeader>
          <CardTitle>User badge</CardTitle>
          <CardDescription>Hover the badge to see the profile card</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm">
          <div>
            <UserBadge user={user} />
          </div>
          <p className="text-muted-foreground">
            <UserBadge user={user} className="align-middle" /> updated the bracket for Spring Cup · 2
            minutes ago
          </p>
        </CardContent>
      </Card>
    </>
  );
}
