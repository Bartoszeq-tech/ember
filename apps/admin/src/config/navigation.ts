import {
  CircleUserRoundIcon,
  ClipboardListIcon,
  DatabaseIcon,
  Gamepad2Icon,
  GaugeIcon,
  KeySquareIcon,
  GitForkIcon,
  PaletteIcon,
  SlidersHorizontalIcon,
  TriangleAlertIcon,
  ScrollTextIcon,
  UserPenIcon,
  HistoryIcon,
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
import { getGameAdmin } from "@/games";

export type NavBadge = {
  label: string | number;
  // "attention" flags something waiting on staff, "new" highlights a fresh feature
  tone?: "default" | "attention" | "new";
};

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
  badge?: NavBadge;
  // Pulsing indicator for pages tracking something happening right now
  live?: boolean;
  // Highlighted with an animated gradient treatment; meant for at most one item per sidebar
  special?: boolean;
  // Shown in the nav but not linked until the page exists
  comingSoon?: boolean;
  // Hidden unless the user holds this permission. In a tournament it's checked within that tournament
  permission?: string;
  // Nested pages, rendered as a collapsible list under the item
  children?: Omit<NavItem, "children" | "icon">[];
};

export type NavSection = {
  label: string;
  items: NavItem[];
};

export const mainNavigation: NavSection[] = [
  {
    label: "General",
    items: [
      { title: "Overview", href: "/", icon: LayoutDashboardIcon, exact: true },
      { title: "Tournaments", href: "/tournaments", icon: TrophyIcon, exact: true },
    ],
  },
  {
    label: "Platform",
    items: [
      { title: "Users", href: "/users", icon: UsersIcon, permission: "users.view" },
      { title: "Roles", href: "/roles", icon: ShieldCheckIcon, permission: "roles.view" },
      { title: "Settings", href: "/settings", icon: SettingsIcon, permission: "instance.settings.manage" },
      { title: "Activity", href: "/activity", icon: HistoryIcon, permission: "activity.view" },
    ],
  },
];

export const instanceSettingsPath = "/settings";

export const instanceSettingsNavigation: SubNavItem[] = [
  { title: "Overview", href: instanceSettingsPath, icon: GaugeIcon, exact: true },
  { title: "Game modules", href: `${instanceSettingsPath}/games`, icon: Gamepad2Icon },
  { title: "Access", href: `${instanceSettingsPath}/access`, icon: KeySquareIcon, comingSoon: true },
  { title: "Data", href: `${instanceSettingsPath}/data`, icon: DatabaseIcon, comingSoon: true },
];

export function tournamentPath(id: string) {
  return `/tournaments/${id}`;
}

export function getTournamentNavigation(id: string, gameId?: string): NavSection[] {
  const base = tournamentPath(id);
  const gamePage = getGameAdmin(gameId)?.page;
  return [
    {
      label: "Tournament",
      items: [{ title: "Overview", href: base, icon: SquareKanbanIcon, exact: true }],
    },
    ...(gamePage
      ? [{ label: "Game", items: [{ title: gamePage.title, href: `${base}/game`, icon: gamePage.icon }] }]
      : []),
    {
      label: "Configuration",
      items: [
        { title: "Settings", href: `${base}/settings`, icon: SettingsIcon },
        { title: "Activity log", href: `${base}/activity`, icon: ScrollTextIcon, permission: "activity.view" },
      ],
    },
  ];
}

export function tournamentSettingsPath(id: string, section?: "branding" | "advanced") {
  const base = `${tournamentPath(id)}/settings`;
  return section ? `${base}/${section}` : base;
}

export function getTournamentSettingsNavigation(id: string): SubNavItem[] {
  return [
    { title: "General", href: tournamentSettingsPath(id), icon: SlidersHorizontalIcon, exact: true },
    { title: "Branding", href: tournamentSettingsPath(id, "branding"), icon: PaletteIcon },
    { title: "Format", href: `${tournamentSettingsPath(id)}/format`, icon: GitForkIcon, comingSoon: true },
    { title: "Registration", href: `${tournamentSettingsPath(id)}/registration`, icon: ClipboardListIcon, comingSoon: true },
    { title: "Advanced", href: tournamentSettingsPath(id, "advanced"), icon: TriangleAlertIcon },
  ];
}

export const accountPath = "/account";

export type SubNavItem = NavItem;

export type AccountNavItem = SubNavItem & {
  description: string;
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
  {
    title: "Activity",
    description: "Your sign-ins and the changes you've made",
    href: `${accountPath}/activity`,
    icon: HistoryIcon,
  },
];

export const usersPath = "/users";

export function userPath(id: string) {
  return `${usersPath}/${id}`;
}

export const invitationsPath = `${usersPath}/invitations`;

export const inviteUserPath = `${usersPath}/invite`;

export function getUserNavigation(id: string): SubNavItem[] {
  const base = userPath(id);
  return [
    { title: "Overview", href: base, icon: CircleUserRoundIcon, exact: true },
    { title: "Account", href: `${base}/account`, icon: UserPenIcon, permission: "users.manage" },
    { title: "Security", href: `${base}/security`, icon: LockKeyholeIcon, permission: "users.manage" },
    { title: "Roles", href: `${base}/roles`, icon: ShieldCheckIcon },
    { title: "Activity", href: `${base}/activity`, icon: HistoryIcon, permission: "activity.view" },
  ];
}

export const rolesPath = "/roles";

export function rolePath(id: string) {
  return `${rolesPath}/${id}`;
}

export const segmentLabels: Record<string, string> = {
  tournaments: "Tournaments",
  game: "Game",
  settings: "Settings",
  branding: "Branding",
  advanced: "Advanced",
  games: "Game modules",
  users: "Users",
  roles: "Roles",
  new: "New",
  invite: "Invite",
  invitations: "Invitations",
  account: "Account",
  security: "Security",
  sessions: "Sessions",
  activity: "Activity",
};

// Drops items the user can't access, and groups and sections left empty by that
export function filterNavigation(sections: NavSection[], can: (permission: string) => boolean): NavSection[] {
  const allowed = (item: { permission?: string }) => !item.permission || can(item.permission);

  return sections.flatMap((section) => {
    const items = section.items.flatMap((item) => {
      if (!allowed(item)) {
        return [];
      }
      if (!item.children) {
        return [item];
      }
      const children = item.children.filter(allowed);
      return children.length ? [{ ...item, children }] : [];
    });
    return items.length ? [{ ...section, items }] : [];
  });
}

export function isNavItemActive(pathname: string, item: Pick<NavItem, "href" | "exact">) {
  if (item.exact) {
    return pathname === item.href;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
