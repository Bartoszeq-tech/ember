"use client";

import { createContext, useContext } from "react";
import Link from "next/link";
import { CalendarIcon, MailIcon, UserRoundXIcon } from "lucide-react";
import { SubNav } from "@/components/layout/sub-nav";
import { ErrorAlert } from "@/components/shared/error-alert";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { getUserNavigation, usersPath } from "@/config/navigation";
import { usePermissions } from "@/features/access/hooks/use-permissions";
import { hasErrorCode } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { UserDetail } from "@/trpc/types";

const UserContext = createContext<UserDetail | null>(null);

// The loaded user for pages rendered inside <UserBoundary>
export function useUser() {
  const user = useContext(UserContext);
  if (!user) {
    throw new Error("useUser must be used within a UserBoundary");
  }
  return user;
}

const joinedFormat = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" });

function UserNotFound() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <UserRoundXIcon />
        </EmptyMedia>
        <EmptyTitle>User not found</EmptyTitle>
        <EmptyDescription>They may have been deleted, or the link is wrong.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button nativeButton={false} render={<Link href={usersPath} />}>
          Back to users
        </Button>
      </EmptyContent>
    </Empty>
  );
}

function UserSkeleton() {
  return (
    <>
      <div className="flex items-center gap-4">
        <Skeleton className="size-14 rounded-2xl" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
        <Skeleton className="h-40" />
        <Skeleton className="h-80" />
      </div>
    </>
  );
}

function UserHeader({ user }: { user: UserDetail }) {
  return (
    <div className="flex min-w-0 items-center gap-4">
      <UserAvatar user={user} className="size-14" fallbackClassName="font-heading text-lg font-semibold" />
      <div className="grid min-w-0 gap-1">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="truncate font-heading text-lg font-semibold tracking-wide uppercase">{user.name}</h1>
          {user.suspended && <Badge variant="destructive">Suspended</Badge>}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="flex min-w-0 items-center gap-1.5">
            <MailIcon className="size-3.5 shrink-0" />
            <span className="truncate">{user.email}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            <CalendarIcon className="size-3.5" />
            Joined {joinedFormat.format(new Date(user.createdAt))}
          </span>
        </div>
      </div>
    </div>
  );
}

// Loads the user from the URL and lays out the header and section nav shared by every user page
export function UserBoundary({ userId, children }: { userId: string; children: React.ReactNode }) {
  const user = trpc.users.byId.useQuery({ id: userId }, { retry: false });
  const { can } = usePermissions();

  if (user.isPending) {
    return <UserSkeleton />;
  }

  if (user.error) {
    return hasErrorCode(user.error, "NOT_FOUND") ? <UserNotFound /> : <ErrorAlert error={user.error} />;
  }

  return (
    <UserContext.Provider value={user.data}>
      <UserHeader user={user.data} />
      <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <SubNav
            label="User"
            items={getUserNavigation(user.data.id).filter((item) => !item.permission || can(item.permission))}
          />
        </aside>
        <div className="min-w-0 max-w-3xl">{children}</div>
      </div>
    </UserContext.Provider>
  );
}
