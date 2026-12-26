import {
  CircleUserRoundIcon,
  DatabaseIcon,
  GaugeIcon,
  HistoryIcon,
  KeySquareIcon,
  LayoutDashboardIcon,
  LockKeyholeIcon,
  type LucideIcon,
  MonitorSmartphoneIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SquareKanbanIcon,
  UserPenIcon,
  UsersIcon,
} from "lucide-react";

export type NavBadge = {
  label: string | number;
  tone?: "default" | "attention" | "new";
};

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
  badge?: NavBadge;
  live?: boolean;
  special?: boolean;
  comingSoon?: boolean;
  permission?: string;
  children?: Omit<NavItem, "children" | "icon">[];
};

export type NavSection = {
  label: string;
  items: NavItem[];
};

export const boardsPath = "/boards";

export function boardPath(id: string) {
  return `${boardsPath}/${id}`;
}

export function boardActivityPath(id: string) {
  return `${boardPath(id)}/activity`;
}

export const mainNavigation: NavSection[] = [
  {
    label: "General",
    items: [
      { title: "Overview", href: "/", icon: LayoutDashboardIcon, exact: true },
      { title: "Boards", href: boardsPath, icon: SquareKanbanIcon },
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
  { title: "Access", href: `${instanceSettingsPath}/access`, icon: KeySquareIcon, permission: "instance.access.manage" },
  { title: "Data", href: `${instanceSettingsPath}/data`, icon: DatabaseIcon, comingSoon: true },
];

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
    description: "Password, connected accounts and two-factor authentication",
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
  boards: "Boards",
  settings: "Settings",
  access: "Access",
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
