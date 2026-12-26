"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { BoardColor } from "@ember/contracts";
import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { boardPath, isNavItemActive } from "@/config/navigation";
import { boardColors } from "@/features/boards/board-styles";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";

// The user's favorite boards by name; nothing until there are some
export function NavFavorites() {
  const pathname = usePathname();
  const favorites = (trpc.boards.list.useQuery().data ?? []).filter((board) => board.favorite).sort((a, b) => a.name.localeCompare(b.name));
  if (!favorites.length) return null;

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Favorites</SidebarGroupLabel>
      <SidebarMenu className="gap-1">
        {favorites.map((board) => (
          <SidebarMenuItem key={board.id}>
            <SidebarMenuButton tooltip={board.name} isActive={isNavItemActive(pathname, { href: boardPath(board.id) })} render={<Link href={boardPath(board.id)} />}>
              {/* The initial tells boards apart when the sidebar is collapsed to icons */}
              <span
                aria-hidden
                className={cn("flex size-4 shrink-0 items-center justify-center rounded text-[0.625rem] leading-none font-semibold text-white", boardColors[board.color as BoardColor]?.swatch ?? "bg-muted-foreground")}
              >
                {[...board.name][0]?.toUpperCase()}
              </span>
              <span className="truncate">{board.name}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}
