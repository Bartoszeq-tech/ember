import {
  CircleUserRoundIcon,
  ClipboardCheckIcon,
  GitForkIcon,
  ListOrderedIcon,
  MegaphoneIcon,
  RadioIcon,
  ScrollTextIcon,
  ShieldIcon,
  SwordsIcon,
  UserPenIcon,
  UserPlusIcon,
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
      { title: "Activity", href: "/activity", icon: HistoryIcon, permission: "activity.view" },
    ],
  },
];

export function tournamentPath(id: string) {
  return `/tournaments/${id}`;
}

// Badge counts are placeholders until the API exposes them
export function getTournamentNavigation(id: string): NavSection[] {
  const base = tournamentPath(id);
  return [
    {
      label: "Tournament",
      items: [
        { title: "Overview", href: base, icon: SquareKanbanIcon, exact: true },
        { title: "Live control", href: `${base}/live`, icon: RadioIcon, live: true, special: true },
        { title: "Announcements", href: `${base}/announcements`, icon: MegaphoneIcon, badge: { label: 3 } },
      ],
    },
    {
      label: "Competition",
      items: [
        {
          title: "Matches",
          href: `${base}/matches`,
          icon: SwordsIcon,
          children: [
            { title: "Schedule", href: `${base}/matches`, exact: true },
            { title: "Results", href: `${base}/matches/results` },
            { title: "Disputes", href: `${base}/matches/disputes`, badge: { label: 2, tone: "attention" } },
          ],
        },
        {
          title: "Brackets",
          href: `${base}/brackets`,
          icon: GitForkIcon,
          children: [
            { title: "Group stage", href: `${base}/brackets`, exact: true },
            { title: "Playoffs", href: `${base}/brackets/playoffs` },
          ],
        },
        { title: "Standings", href: `${base}/standings`, icon: ListOrderedIcon },
      ],
    },
    {
      label: "Participants",
      items: [
        { title: "Teams", href: `${base}/teams`, icon: UsersIcon, badge: { label: 16 } },
        {
          title: "Registrations",
          href: `${base}/registrations`,
          icon: UserPlusIcon,
          badge: { label: 4, tone: "attention" },
        },
        { title: "Check-in", href: `${base}/check-in`, icon: ClipboardCheckIcon, badge: { label: "New", tone: "new" } },
      ],
    },
    {
      label: "Configuration",
      items: [
        {
          title: "Settings",
          href: `${base}/settings`,
          icon: SettingsIcon,
          children: [
            { title: "General", href: `${base}/settings`, exact: true },
            { title: "Format & rules", href: `${base}/settings/format` },
            { title: "Staff", href: `${base}/settings/staff` },
            { title: "Integrations", href: `${base}/settings/integrations`, comingSoon: true },
          ],
        },
        { title: "Moderation", href: `${base}/moderation`, icon: ShieldIcon, comingSoon: true },
        { title: "Activity log", href: `${base}/activity`, icon: ScrollTextIcon, permission: "activity.view" },
      ],
    },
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
  settings: "Settings",
  users: "Users",
  roles: "Roles",
  new: "New",
  invite: "Invite",
  invitations: "Invitations",
  account: "Account",
  security: "Security",
  sessions: "Sessions",
  activity: "Activity",
  live: "Live control",
  announcements: "Announcements",
  matches: "Matches",
  results: "Results",
  disputes: "Disputes",
  brackets: "Brackets",
  playoffs: "Playoffs",
  standings: "Standings",
  teams: "Teams",
  registrations: "Registrations",
  "check-in": "Check-in",
  format: "Format & rules",
  staff: "Staff",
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
