"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronsUpDownIcon, ListIcon, TrophyIcon } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { tournamentPath } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { useCurrentTournament } from "@/features/tournaments/hooks/use-current-tournament";
import { trpc } from "@/trpc/client";

export function TournamentSwitcher() {
  const router = useRouter();
  const { isMobile } = useSidebar();
  const { id: tournamentId, tournament } = useCurrentTournament();
  const tournaments = trpc.tournaments.list.useQuery();

  const title = tournamentId ? (tournament.data?.name ?? "Tournament") : `${siteConfig.name} Admin`;
  const subtitle = tournamentId ? "Tournament" : "No tournament selected";

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="h-10 data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground"
              />
            }
          >
            <BrandLogo />
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{title}</span>
              <span className="truncate text-xs text-muted-foreground">{subtitle}</span>
            </div>
            <ChevronsUpDownIcon className="ml-auto" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="min-w-56"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel>Switch tournament</DropdownMenuLabel>
              {tournaments.data?.map((item) => (
                <DropdownMenuItem key={item.id} onClick={() => router.push(tournamentPath(item.id))}>
                  <TrophyIcon />
                  <span className="truncate">{item.name}</span>
                </DropdownMenuItem>
              ))}
              {tournaments.data?.length === 0 && (
                <DropdownMenuItem disabled>No tournaments yet</DropdownMenuItem>
              )}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/tournaments" />}>
              <ListIcon />
              All tournaments
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
