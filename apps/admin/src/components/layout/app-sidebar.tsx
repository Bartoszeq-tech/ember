"use client";

import Link from "next/link";
import { ChevronLeftIcon } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { getTournamentNavigation, mainNavigation, type NavSection as NavSectionConfig } from "@/config/navigation";
import { useCurrentTournament } from "@/features/tournaments/hooks/use-current-tournament";
import type { SessionUser } from "@/lib/auth/session";
import { NavSection } from "./nav-section";
import { NavUser } from "./nav-user";
import { TournamentSwitcher } from "./tournament-switcher";

function BackToTournaments() {
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <>
      <SidebarGroup>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="All tournaments"
              className="text-sidebar-foreground/60 hover:text-sidebar-foreground"
              render={<Link href="/tournaments" />}
              onClick={() => isMobile && setOpenMobile(false)}
            >
              <ChevronLeftIcon className="transition-transform duration-200 group-hover/menu-button:-translate-x-0.5" />
              <span>All tournaments</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
      <SidebarSeparator className="mx-4 w-auto" />
    </>
  );
}

type AppSidebarProps = React.ComponentProps<typeof Sidebar> & {
  user: SessionUser;
};

export function AppSidebar({ user, ...props }: AppSidebarProps) {
  const { slug } = useCurrentTournament();

  // Inside a tournament the sidebar is dedicated to its pages; the rest of the app is one click back
  const sections: NavSectionConfig[] = slug ? getTournamentNavigation(slug) : mainNavigation;

  return (
    <Sidebar collapsible="icon" {...props}>
      {/* Same height as AppHeader so the bottom borders form one line */}
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border py-0">
        <TournamentSwitcher />
      </SidebarHeader>
      <SidebarContent>
        {slug && <BackToTournaments />}
        {sections.map((section) => (
          <NavSection key={section.label} label={section.label} items={section.items} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
