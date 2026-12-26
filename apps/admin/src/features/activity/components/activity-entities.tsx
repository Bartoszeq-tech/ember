"use client";

import { createContext, useContext } from "react";
import Link from "next/link";
import { MailIcon, SquareKanbanIcon, StickyNoteIcon } from "lucide-react";
import { boardPath, rolePath, userPath } from "@/config/navigation";
import { usePermissions } from "@/features/access/hooks/use-permissions";
import { rolePaint } from "@/features/roles/role-colors";
import { cn } from "@/lib/utils";
import type { EntityRef } from "../format";

export type ActivityLookups = {
  roles: Record<string, { name: string; color: string }>;
  // The board whose own page this is, which needn't be named in every row
  boardId?: string;
};

export const ActivityLookupsContext = createContext<ActivityLookups>({
  roles: {},
});

export function useEntityHref() {
  const { can } = usePermissions();
  return (entity: EntityRef) => {
    if (!entity.id) return null;
    if (entity.type === "user" && can("users.view")) return userPath(entity.id);
    if (entity.type === "role" && can("roles.view")) return rolePath(entity.id);
    if (entity.type === "board") return boardPath(entity.id);
    return null;
  };
}

const chipClassName =
  "inline-flex h-6 max-w-full min-w-0 items-center gap-2 rounded-md text-xs font-medium outline-none transition-colors duration-200 ease-out focus-visible:ring-[3px] focus-visible:ring-ring/50";

function Chip({
  href,
  title,
  className,
  style,
  children,
}: {
  href: string | null;
  title?: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  if (!href) {
    return (
      <span title={title} className={cn(chipClassName, className)} style={style}>
        {children}
      </span>
    );
  }
  return (
    <Link
      href={href}
      title={title}
      onClick={(event) => event.stopPropagation()}
      className={cn(chipClassName, className)} style={style}
    >
      {children}
    </Link>
  );
}

export function RoleChip({ role }: { role: EntityRef }) {
  const href = useEntityHref()(role);
  const { roles } = useContext(ActivityLookupsContext);
  const current = role.id ? roles[role.id] : undefined;
  const color = rolePaint(current?.color ?? "slate");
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
        color.badge.className,
        href && current && "hover:brightness-110",
        !current && "opacity-60",
      )}
      style={color.badge.style}
    >
      <span
        aria-hidden
        className={cn("size-2 shrink-0 rounded-full", color.swatch.className)}
        style={color.swatch.style}
      />
      <span className="truncate">{name}</span>
    </Chip>
  );
}

export function BoardChip({ board }: { board: EntityRef }) {
  const href = useEntityHref()(board);
  return (
    <Chip href={href} className="bg-secondary pr-3 pl-1.5 text-secondary-foreground hover:bg-foreground/10">
      <SquareKanbanIcon className="size-3.5 shrink-0 text-primary" />
      <span className="truncate">{board.label ?? "a deleted board"}</span>
    </Chip>
  );
}

// Opens the card on its board
export function CardChip({ card, board }: { card: EntityRef; board: EntityRef | null }) {
  const href = board?.id && card.id ? `${boardPath(board.id)}?card=${card.id}` : null;
  return (
    <Chip href={href} title={card.label ?? undefined} className="max-w-72 bg-secondary pr-3 pl-1.5 text-secondary-foreground hover:bg-foreground/10">
      <StickyNoteIcon className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="truncate">{card.label ?? "a deleted card"}</span>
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

export function EntityChip({ entity, board = null }: { entity: EntityRef; board?: EntityRef | null }) {
  if (entity.type === "card") return <CardChip card={entity} board={board} />;
  if (entity.type === "role") return <RoleChip role={entity} />;
  if (entity.type === "board") return <BoardChip board={entity} />;
  if (entity.type === "invitation")
    return <InvitationChip invitation={entity} />;
  return (
    <span className="font-medium">
      {entity.label ?? `a deleted ${entity.type}`}
    </span>
  );
}
