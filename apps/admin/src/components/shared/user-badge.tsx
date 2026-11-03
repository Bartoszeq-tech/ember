"use client";

import Link from "next/link";
import { AtSignIcon, InfoIcon, MailIcon } from "lucide-react";
import { UserAvatar } from "@/components/shared/user-avatar";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Skeleton } from "@/components/ui/skeleton";
import { userHandle } from "@/lib/users";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";

type BadgeUser = {
  name: string;
  email?: string | null;
  image?: string | null;
  username?: string | null;
  displayUsername?: string | null;
};

type UserBadgeProps = ({ user: BadgeUser; userId?: never } | { userId: string; user?: never }) & {
  className?: string;
  href?: string | null;
  note?: string;
};

export function UserBadge({ user, userId, className, href, note }: UserBadgeProps) {
  if (user) {
    return <UserBadgeView user={user} className={className} href={href} note={note} />;
  }
  return <FetchedUserBadge userId={userId} className={className} />;
}

function FetchedUserBadge({ userId, className }: { userId: string; className?: string }) {
  const user = trpc.users.byId.useQuery({ id: userId }, { retry: false });

  if (user.data) {
    return <UserBadgeView user={user.data} className={className} />;
  }
  if (user.isPending) {
    return <Skeleton className={cn("inline-block h-6 w-24 rounded-md align-middle", className)} />;
  }
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-md bg-secondary px-2.5 text-xs font-medium text-muted-foreground",
        className,
      )}
    >
      Unknown user
    </span>
  );
}

function UserBadgeView({
  user,
  className,
  href,
  note,
}: {
  user: BadgeUser;
  className?: string;
  href?: string | null;
  note?: string;
}) {
  const handle = userHandle(user);

  return (
    <HoverCard>
      <HoverCardTrigger
        delay={300}
        render={href ? <Link href={href} /> : <span tabIndex={0} />}
        className={cn(
          "inline-flex h-6 max-w-full min-w-0 cursor-pointer items-center select-none gap-1.5 rounded-md bg-secondary py-1 pr-2.5 pl-1 text-xs font-medium text-secondary-foreground transition-colors duration-200 ease-out outline-none hover:bg-foreground/10 focus-visible:ring-[3px] focus-visible:ring-ring/50 data-popup-open:bg-foreground/10",
          className,
        )}
      >
        <UserAvatar
          user={user}
          className="size-4 rounded-full after:rounded-full after:border-none"
          fallbackClassName="rounded-full bg-primary/20 text-[8px] font-semibold text-primary"
        />
        <span className="truncate">{user.name}</span>
      </HoverCardTrigger>

      <HoverCardContent align="start" className="w-72 overflow-hidden p-0">
        {/* Decorative banner the avatar overlaps, matching the profile page */}
        <div aria-hidden className="h-16 bg-linear-to-br from-primary/35 via-primary/10 to-transparent bg-muted" />
        <div className="-mt-8 grid gap-3 px-4 pb-4">
          <UserAvatar
            user={user}
            className="size-16 ring-4 ring-popover"
            fallbackClassName="font-heading text-xl font-semibold"
          />
          <div className="grid min-w-0 gap-1">
            <p className="truncate font-semibold leading-tight">{user.name}</p>
            {handle && (
              <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                <AtSignIcon className="size-3.5 shrink-0" />
                <span className="truncate">{handle}</span>
              </span>
            )}
            {user.email && (
              <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                <MailIcon className="size-3.5 shrink-0" />
                <span className="truncate">{user.email}</span>
              </span>
            )}
            {note && (
              <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                <InfoIcon className="size-3.5 shrink-0" />
                <span className="truncate">{note}</span>
              </span>
            )}
          </div>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}
