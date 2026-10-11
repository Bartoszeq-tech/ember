"use client";

import { AtSignIcon, MailIcon } from "lucide-react";
import { UserAvatar } from "@/components/shared/user-avatar";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { cn } from "@/lib/utils";

type UserBadgeProps = {
  user: { name: string; email: string; image?: string | null; username?: string | null };
  className?: string;
};

export function UserBadge({ user, className }: UserBadgeProps) {
  return (
    <HoverCard>
      <HoverCardTrigger
        delay={300}
        render={<span tabIndex={0} />}
        className={cn(
          "inline-flex h-6 max-w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-md bg-secondary py-1 pr-2.5 pl-1 text-xs font-medium text-secondary-foreground transition-colors duration-200 ease-out outline-none hover:bg-foreground/10 focus-visible:ring-[3px] focus-visible:ring-ring/50 data-popup-open:bg-foreground/10",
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
            {user.username && (
              <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                <AtSignIcon className="size-3.5 shrink-0" />
                <span className="truncate">{user.username}</span>
              </span>
            )}
            <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
              <MailIcon className="size-3.5 shrink-0" />
              <span className="truncate">{user.email}</span>
            </span>
          </div>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}
