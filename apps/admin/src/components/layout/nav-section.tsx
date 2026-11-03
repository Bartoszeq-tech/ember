"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Collapsible } from "@base-ui/react/collapsible";
import { ChevronRightIcon } from "lucide-react";
import { isNavItemActive, type NavBadge, type NavItem } from "@/config/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const badgeToneClassName: Record<NonNullable<NavBadge["tone"]>, string> = {
  default: "bg-sidebar-accent text-sidebar-foreground/70",
  attention: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  new: "bg-sidebar-primary/12 text-sidebar-primary uppercase tracking-wide text-[0.625rem]",
};

function ItemBadge({ badge }: { badge: NavBadge }) {
  return (
    <span
      className={cn(
        "ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md px-1.5 text-xs font-medium tabular-nums group-data-[collapsible=icon]:hidden",
        badgeToneClassName[badge.tone ?? "default"],
      )}
    >
      {badge.label}
    </span>
  );
}

// Special items use the primary color so the indicator blends with their highlight
function LiveIndicator({ primary }: { primary?: boolean }) {
  return (
    <>
      <span
        className={cn(
          "ml-auto flex shrink-0 items-center gap-1.5 text-[0.625rem] font-semibold tracking-wide uppercase group-data-[collapsible=icon]:hidden",
          primary ? "text-sidebar-primary" : "text-destructive",
        )}
      >
        <LiveDot primary={primary} />
        Live
      </span>
      {/* With the sidebar collapsed to icons, the dot sits on the icon's corner instead */}
      <span className="absolute top-1 right-1 hidden group-data-[collapsible=icon]:flex">
        <LiveDot primary={primary} />
      </span>
    </>
  );
}

function LiveDot({ primary }: { primary?: boolean }) {
  const color = primary ? "bg-sidebar-primary" : "bg-destructive";
  return (
    <span className="relative flex size-1.5">
      <span className={cn("absolute inline-flex size-full animate-ping rounded-full opacity-75", color)} />
      <span className={cn("relative inline-flex size-1.5 rounded-full", color)} />
    </span>
  );
}

function ComingSoonBadge() {
  return (
    <span className="ml-auto shrink-0 rounded-md border border-sidebar-border px-1.5 text-[0.625rem] text-sidebar-foreground/50 group-data-[collapsible=icon]:hidden">
      Soon
    </span>
  );
}

function NavLeaf({ item }: { item: NavItem }) {
  const pathname = usePathname();

  if (item.comingSoon) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton tooltip={`${item.title} (soon)`} aria-disabled className="cursor-not-allowed opacity-50">
          <item.icon />
          <span className="truncate">{item.title}</span>
          <ComingSoonBadge />
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  return (
    <SidebarMenuItem className={cn(item.special && "nav-special")}>
      {item.special && <span aria-hidden className="nav-special-glow" />}
      <SidebarMenuButton
        tooltip={item.title}
        isActive={isNavItemActive(pathname, item)}
        className={cn("relative", item.special && "nav-special-button")}
        render={<Link href={item.href} />}
      >
        <item.icon />
        <span className={cn("truncate", item.special && "nav-special-text")}>{item.title}</span>
        {item.live && <LiveIndicator primary={item.special} />}
        {item.badge && <ItemBadge badge={item.badge} />}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function NavGroupItem({
  item,
  subItems,
  open,
  onOpenChange,
}: {
  item: NavItem;
  subItems: NonNullable<NavItem["children"]>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const pathname = usePathname();
  const { state, isMobile } = useSidebar();
  const active = isNavItemActive(pathname, item);

  // Collapsed to icons there is no room for the children, so they open in a flyout instead
  if (state === "collapsed" && !isMobile) {
    return (
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            openOnHover
            delay={100}
            render={
              <SidebarMenuButton
                isActive={active}
                className="data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground"
              />
            }
          >
            <item.icon />
            <span>{item.title}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="start" sideOffset={8} className="min-w-48">
            <DropdownMenuGroup>
              <DropdownMenuLabel>{item.title}</DropdownMenuLabel>
              {subItems.map((child) =>
                child.comingSoon ? (
                  <DropdownMenuItem key={child.href} disabled>
                    {child.title}
                    <ComingSoonBadge />
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    key={child.href}
                    className={cn(isNavItemActive(pathname, child) && "font-medium")}
                    render={<Link href={child.href} />}
                  >
                    {child.title}
                    {child.badge && <ItemBadge badge={child.badge} />}
                  </DropdownMenuItem>
                ),
              )}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    );
  }

  return (
    <Collapsible.Root open={open} onOpenChange={onOpenChange} render={<SidebarMenuItem />}>
      <Collapsible.Trigger
        render={
          <SidebarMenuButton
            className={cn(active && !open && "text-sidebar-accent-foreground font-medium")}
          />
        }
      >
        <item.icon />
        <span className="truncate">{item.title}</span>
        <ChevronRightIcon
          className={cn(
            "ml-auto text-sidebar-foreground/50 transition-transform duration-200 ease-out",
            open && "rotate-90",
          )}
        />
      </Collapsible.Trigger>
      <Collapsible.Panel className="h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-200 ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0">
        <SidebarMenuSub className="mx-0 ml-4 translate-x-0 gap-0.5 border-sidebar-border/70 py-1 pr-0 pl-2">
          {subItems.map((child) => {
            const childActive = !child.comingSoon && isNavItemActive(pathname, child);
            return (
              <SidebarMenuSubItem
                key={child.href}
                // Accent bar laid over the rail marks the current page
                className={cn(
                  "before:absolute before:inset-y-1 before:-left-[9.5px] before:w-0.5 before:rounded-full before:bg-sidebar-primary before:opacity-0 before:transition-opacity",
                  childActive && "before:opacity-100",
                )}
              >
                {child.comingSoon ? (
                  <SidebarMenuSubButton
                    aria-disabled
                    className="translate-x-0 cursor-not-allowed text-sidebar-foreground/40"
                    render={<span />}
                  >
                    <span className="truncate">{child.title}</span>
                    <ComingSoonBadge />
                  </SidebarMenuSubButton>
                ) : (
                  <SidebarMenuSubButton
                    isActive={childActive}
                    className="translate-x-0 text-sidebar-foreground/65 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground data-active:bg-transparent data-active:font-medium data-active:text-sidebar-foreground"
                    render={<Link href={child.href} />}
                  >
                    <span className="truncate">{child.title}</span>
                    {child.badge && <ItemBadge badge={child.badge} />}
                  </SidebarMenuSubButton>
                )}
              </SidebarMenuSubItem>
            );
          })}
        </SidebarMenuSub>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

type NavSectionProps = {
  label: string;
  items: NavItem[];
  // Groups are an accordion across all sections: opening one closes the rest
  openGroup: string | null;
  onOpenGroupChange: (href: string | null) => void;
};

export function NavSection({ label, items, openGroup, onOpenGroupChange }: NavSectionProps) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarMenu className="gap-1">
        {items.map((item) =>
          item.children?.length ? (
            <NavGroupItem
              key={item.href}
              item={item}
              subItems={item.children}
              open={openGroup === item.href}
              onOpenChange={(open) => onOpenGroupChange(open ? item.href : null)}
            />
          ) : (
            <NavLeaf key={item.href} item={item} />
          ),
        )}
      </SidebarMenu>
    </SidebarGroup>
  );
}
