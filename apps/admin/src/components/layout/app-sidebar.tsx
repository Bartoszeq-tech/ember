"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
import {
  filterNavigation,
  getTournamentNavigation,
  isNavItemActive,
  mainNavigation,
  type NavSection as NavSectionConfig,
} from "@/config/navigation";
import { usePermissions } from "@/features/access/hooks/use-permissions";
import { useCurrentTournament } from "@/features/tournaments/hooks/use-current-tournament";
import type { SessionUser } from "@/lib/auth/session";
import { NavSection, type NavGroupState } from "./nav-section";
import { NavUser } from "./nav-user";
import { TournamentSwitcher } from "./tournament-switcher";

// The open group follows the current route; a manual toggle overrides it until the next navigation
function useNavGroups(sections: NavSectionConfig[]): NavGroupState {
  const pathname = usePathname();
  const [toggled, setToggled] = useState<{ pathname: string; href: string | null }>();

  const activeGroup =
    sections
      .flatMap((section) => section.items)
      .find((item) => item.children?.length && isNavItemActive(pathname, item))?.href ?? null;

  return {
    openGroup: toggled?.pathname === pathname ? toggled.href : activeGroup,
    setOpenGroup: (href) => setToggled({ pathname, href }),
  };
}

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
  const { id: tournamentId } = useCurrentTournament();
  const { can } = usePermissions();

  // Inside a tournament the sidebar is dedicated to its pages; the rest of the app is one click back
  const sections = filterNavigation(
    tournamentId ? getTournamentNavigation(tournamentId) : mainNavigation,
    (permission) => can(permission, tournamentId),
  );
  const groups = useNavGroups(sections);

  return (
    <Sidebar collapsible="icon" {...props}>
      {/* Same height as AppHeader so the bottom borders form one line */}
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border py-0">
        <TournamentSwitcher />
      </SidebarHeader>
      <SidebarContent>
        {tournamentId && <BackToTournaments />}
        {sections.map((section) => (
          <NavSection key={section.label} label={section.label} items={section.items} groups={groups} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
