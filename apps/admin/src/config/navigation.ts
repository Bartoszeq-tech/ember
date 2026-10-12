import {
  CircleUserRoundIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  LockKeyholeIcon,
  MonitorSmartphoneIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SquareKanbanIcon,
  TrophyIcon,
  UsersIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
};

export type NavSection = {
  label: string;
  items: NavItem[];
};

export const mainNavigation: NavSection[] = [
  {
    label: "Platform",
    items: [
      { title: "Overview", href: "/", icon: LayoutDashboardIcon, exact: true },
      { title: "Tournaments", href: "/tournaments", icon: TrophyIcon, exact: true },
    ],
  },
  {
    label: "Access",
    items: [
      { title: "Users", href: "/users", icon: UsersIcon },
      { title: "Roles", href: "/roles", icon: ShieldCheckIcon },
    ],
  },
];

export function tournamentPath(slug: string) {
  return `/tournaments/${slug}`;
}

export function getTournamentNavigation(slug: string): NavSection[] {
  const base = tournamentPath(slug);
  return [
    {
      label: "Tournament",
      items: [{ title: "Overview", href: base, icon: SquareKanbanIcon, exact: true }],
    },
    {
      label: "Configuration",
      items: [{ title: "Settings", href: `${base}/settings`, icon: SettingsIcon }],
    },
  ];
}

export const accountPath = "/account";

export type AccountNavItem = NavItem & {
  description: string;
  // Shown in the nav but not linked until the page exists
  comingSoon?: boolean;
};

export const accountNavigation: AccountNavItem[] = [
  {
    title: "Profile",
    description: "Your name, avatar and contact details",
    href: accountPath,
    icon: CircleUserRoundIcon,
    exact: true,
  },
  {
    title: "Security",
    description: "Password and two-factor authentication",
    href: `${accountPath}/security`,
    icon: LockKeyholeIcon,
  },
  {
    title: "Sessions",
    description: "Devices signed in to your account",
    href: `${accountPath}/sessions`,
    icon: MonitorSmartphoneIcon,
  },
];

export const segmentLabels: Record<string, string> = {
  tournaments: "Tournaments",
  settings: "Settings",
  users: "Users",
  roles: "Roles",
  new: "New",
  account: "Account",
  security: "Security",
  sessions: "Sessions",
};

export function isNavItemActive(pathname: string, item: NavItem) {
  if (item.exact) {
    return pathname === item.href;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
