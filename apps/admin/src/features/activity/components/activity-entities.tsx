"use client";

import { createContext, useContext } from "react";
import Link from "next/link";
import { MailIcon } from "lucide-react";
import { rolePath, tournamentPath, userPath } from "@/config/navigation";
import { usePermissions } from "@/features/access/hooks/use-permissions";
import { roleColors, type RoleColor } from "@/features/roles/role-colors";
import { TournamentIcon } from "@/features/tournaments/components/tournament-icon";
import { cn } from "@/lib/utils";
import type { EntityRef } from "../format";

export type ActivityLookups = {
  roles: Record<string, { name: string; color: string }>;
  tournaments: Record<string, { name: string; game: string }>;
};

export const ActivityLookupsContext = createContext<ActivityLookups>({
  roles: {},
  tournaments: {},
});

export function useEntityHref() {
  const { can } = usePermissions();
  return (entity: EntityRef) => {
    if (!entity.id) return null;
    if (entity.type === "user" && can("users.view")) return userPath(entity.id);
    if (entity.type === "role" && can("roles.view")) return rolePath(entity.id);
    if (entity.type === "tournament") return tournamentPath(entity.id);
    return null;
  };
}

const chipClassName =
  "inline-flex h-6 max-w-full min-w-0 items-center gap-2 rounded-md text-xs font-medium outline-none transition-colors duration-200 ease-out focus-visible:ring-[3px] focus-visible:ring-ring/50";

function Chip({
  href,
  title,
  className,
  children,
}: {
  href: string | null;
  title?: string;
  className?: string;
  children: React.ReactNode;
}) {
  if (!href) {
    return (
      <span title={title} className={cn(chipClassName, className)}>
        {children}
      </span>
    );
  }
  return (
    <Link
      href={href}
      title={title}
      onClick={(event) => event.stopPropagation()}
      className={cn(chipClassName, className)}
    >
      {children}
    </Link>
  );
}

export function RoleChip({ role }: { role: EntityRef }) {
  const href = useEntityHref()(role);
  const { roles } = useContext(ActivityLookupsContext);
  const current = role.id ? roles[role.id] : undefined;
  const color =
    roleColors[(current?.color as RoleColor) ?? "slate"] ?? roleColors.slate;
  const name = current?.name ?? role.label ?? "Deleted role";
  const renamed = current && role.label && current.name !== role.label;

  return (
    <Chip
      href={current ? href : null}
      title={
        !current
          ? "This role no longer exists"
          : renamed
            ? `Called “${role.label}” at the time`
            : undefined
      }
      className={cn(
        "border pr-3 pl-2",
        color.badge,
        href && current && "hover:brightness-110",
        !current && "opacity-60",
      )}
    >
      <span
        aria-hidden
        className={cn("size-2 shrink-0 rounded-full", color.swatch)}
      />
      <span className="truncate">{name}</span>
    </Chip>
  );
}

export function TournamentChip({
  tournament,
  game,
}: {
  tournament: EntityRef;
  game?: string | null;
}) {
  const href = useEntityHref()(tournament);
  const { tournaments } = useContext(ActivityLookupsContext);
  const current = tournament.id ? tournaments[tournament.id] : undefined;
  const name = current?.name ?? tournament.label ?? "Deleted tournament";

  return (
    <Chip
      href={current ? href : null}
      title={current ? undefined : "This tournament no longer exists"}
      className={cn(
        "bg-secondary pr-3 pl-1 text-secondary-foreground",
        current && "hover:bg-foreground/10",
        !current && "text-muted-foreground opacity-70",
      )}
    >
      <TournamentIcon
        tournament={{ game: current?.game ?? game ?? "" }}
        className="size-4 rounded-sm [&_svg]:size-3"
      />
      <span
        className={cn(
          "truncate",
          !current && "line-through decoration-muted-foreground/50",
        )}
      >
        {name}
      </span>
    </Chip>
  );
}

export function InvitationChip({ invitation }: { invitation: EntityRef }) {
  return (
    <Chip
      href={null}
      className="bg-secondary pr-3 pl-1.5 text-secondary-foreground"
    >
      <MailIcon className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="truncate">
        {invitation.label ?? "a deleted invitation"}
      </span>
    </Chip>
  );
}

export function EntityChip({
  entity,
  game,
}: {
  entity: EntityRef;
  game?: string | null;
}) {
  if (entity.type === "role") return <RoleChip role={entity} />;
  if (entity.type === "tournament")
    return <TournamentChip tournament={entity} game={game} />;
  if (entity.type === "invitation")
    return <InvitationChip invitation={entity} />;
  return (
    <span className="font-medium">
      {entity.label ?? `a deleted ${entity.type}`}
    </span>
  );
}
