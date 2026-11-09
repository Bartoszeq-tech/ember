import type { AuditAction } from "@anymatch/contracts";
import {
  BadgeMinusIcon,
  BadgePlusIcon,
  KeyRoundIcon,
  LinkIcon,
  LogInIcon,
  LogOutIcon,
  MailCheckIcon,
  MailIcon,
  MailXIcon,
  SendIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  ShieldEllipsisIcon,
  ShieldMinusIcon,
  ShieldOffIcon,
  ShieldPlusIcon,
  SquarePenIcon,
  ToggleLeftIcon,
  ToggleRightIcon,
  Trash2Icon,
  TrophyIcon,
  UserCheckIcon,
  UserPenIcon,
  UserPlusIcon,
  UserXIcon,
  type LucideIcon,
} from "lucide-react";

export type ActivityTone = "emerald" | "red" | "amber" | "sky" | "violet" | "indigo" | "blue" | "slate" | "orange";

export const toneClasses: Record<ActivityTone, string> = {
  emerald: "bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400",
  red: "bg-red-500/10 text-red-600 ring-red-500/20 dark:text-red-400",
  amber: "bg-amber-500/10 text-amber-600 ring-amber-500/20 dark:text-amber-400",
  sky: "bg-sky-500/10 text-sky-600 ring-sky-500/20 dark:text-sky-400",
  violet: "bg-violet-500/10 text-violet-600 ring-violet-500/20 dark:text-violet-400",
  indigo: "bg-indigo-500/10 text-indigo-600 ring-indigo-500/20 dark:text-indigo-400",
  blue: "bg-blue-500/10 text-blue-600 ring-blue-500/20 dark:text-blue-400",
  slate: "bg-slate-500/10 text-slate-600 ring-slate-500/20 dark:text-slate-300",
  orange: "bg-orange-500/10 text-orange-600 ring-orange-500/20 dark:text-orange-400",
};

export const actionIcons: Record<AuditAction, { icon: LucideIcon; tone: ActivityTone }> = {
  "auth.sign_in": { icon: LogInIcon, tone: "emerald" },
  "auth.sign_in_failed": { icon: ShieldAlertIcon, tone: "red" },
  "auth.password_changed": { icon: KeyRoundIcon, tone: "amber" },
  "auth.password_reset": { icon: KeyRoundIcon, tone: "amber" },
  "auth.two_factor_enabled": { icon: ShieldCheckIcon, tone: "emerald" },
  "auth.two_factor_disabled": { icon: ShieldOffIcon, tone: "red" },
  "auth.sessions_revoked": { icon: LogOutIcon, tone: "slate" },

  "user.profile_updated": { icon: UserPenIcon, tone: "sky" },
  "user.email_changed": { icon: MailIcon, tone: "sky" },
  "user.password_reset_sent": { icon: KeyRoundIcon, tone: "amber" },
  "user.two_factor_disabled": { icon: ShieldOffIcon, tone: "red" },
  "user.sessions_revoked": { icon: LogOutIcon, tone: "orange" },
  "user.suspended": { icon: UserXIcon, tone: "red" },
  "user.unsuspended": { icon: UserCheckIcon, tone: "emerald" },
  "user.deleted": { icon: Trash2Icon, tone: "red" },

  "invitation.created": { icon: UserPlusIcon, tone: "violet" },
  "invitation.resent": { icon: SendIcon, tone: "violet" },
  "invitation.link_created": { icon: LinkIcon, tone: "violet" },
  "invitation.revoked": { icon: MailXIcon, tone: "slate" },
  "invitation.accepted": { icon: MailCheckIcon, tone: "emerald" },

  "role.created": { icon: ShieldPlusIcon, tone: "indigo" },
  "role.updated": { icon: ShieldEllipsisIcon, tone: "indigo" },
  "role.deleted": { icon: ShieldMinusIcon, tone: "red" },
  "role.assigned": { icon: BadgePlusIcon, tone: "indigo" },
  "role.unassigned": { icon: BadgeMinusIcon, tone: "orange" },

  "tournament.created": { icon: TrophyIcon, tone: "blue" },
  "tournament.updated": { icon: SquarePenIcon, tone: "blue" },
  "tournament.deleted": { icon: Trash2Icon, tone: "red" },

  "instance.game_enabled": { icon: ToggleRightIcon, tone: "emerald" },
  "instance.game_disabled": { icon: ToggleLeftIcon, tone: "slate" },
};
