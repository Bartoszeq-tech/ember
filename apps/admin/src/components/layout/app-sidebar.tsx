"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo, BrandWordmark } from "@/components/shared/brand-logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
  filterNavigation,
  isNavItemActive,
  mainNavigation,
  type NavSection as NavSectionConfig,
} from "@/config/navigation";
import { usePermissions } from "@/features/access/hooks/use-permissions";
import type { SessionUser } from "@/lib/auth/session";
import { NavFavorites } from "./nav-favorites";
import { NavSection } from "./nav-section";
import { NavUser } from "./nav-user";

function useOpenGroup(sections: NavSectionConfig[]) {
  const pathname = usePathname();
  const activeGroup =
    sections
      .flatMap((section) => section.items)
      .find((item) => item.children?.length && isNavItemActive(pathname, item))?.href ?? null;

  const [openGroup, setOpenGroup] = useState(activeGroup);
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setOpenGroup(activeGroup);
  }

  return [openGroup, setOpenGroup] as const;
}

function SidebarBrand() {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        {/* The menu shrinks icons inside its buttons to 16px; the brand sets its own sizes instead: 28px beside the
            name, and filling the 32px button when collapsed, centred on the same line as the nav icons below */}
        <SidebarMenuButton
          size="lg"
          className="h-10 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:rounded-lg"
          tooltip="Home"
          render={<Link href="/" />}
        >
          <BrandLogo className="hidden size-8! group-data-[collapsible=icon]:block" />
          <span className="flex flex-1 items-center pl-1 group-data-[collapsible=icon]:hidden">
            <BrandWordmark className="h-7 w-auto [&_svg]:size-7!" />
          </span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

type AppSidebarProps = React.ComponentProps<typeof Sidebar> & {
  user: SessionUser;
};

export function AppSidebar({ user, ...props }: AppSidebarProps) {
  const { can } = usePermissions();
  const sections = filterNavigation(mainNavigation, can);
  const [openGroup, setOpenGroup] = useOpenGroup(sections);

  return (
    <Sidebar collapsible="icon" {...props}>
      {/* Same height as AppHeader so the bottom borders form one line */}
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border py-0">
        <SidebarBrand />
      </SidebarHeader>
      <SidebarContent>
        {sections.map((section, index) => (
          <Fragment key={section.label}>
            <NavSection label={section.label} items={section.items} openGroup={openGroup} onOpenGroupChange={setOpenGroup} />
            {/* Right under the section with Boards */}
            {index === 0 && <NavFavorites />}
          </Fragment>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  );
}
