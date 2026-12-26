import { isCustomColor, ROLE_COLORS, type RoleColor } from "@ember/contracts";
import { customColorLabel, customPaints, type Paint } from "@/lib/colors";

export type { RoleColor };

type RoleColorClasses = {
  label: string;
  badge: string;
  swatch: string;
};

const roleColors: Record<(typeof ROLE_COLORS)[number], RoleColorClasses> = {
  slate: {
    label: "Slate",
    badge: "border-slate-500/25 bg-slate-500/10 text-slate-700 dark:text-slate-300",
    swatch: "bg-slate-500",
  },
  red: {
    label: "Red",
    badge: "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400",
    swatch: "bg-red-500",
  },
  orange: {
    label: "Orange",
    badge: "border-orange-500/25 bg-orange-500/10 text-orange-700 dark:text-orange-400",
    swatch: "bg-orange-500",
  },
  amber: {
    label: "Amber",
    badge: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    swatch: "bg-amber-500",
  },
  lime: {
    label: "Lime",
    badge: "border-lime-500/25 bg-lime-500/10 text-lime-700 dark:text-lime-400",
    swatch: "bg-lime-500",
  },
  emerald: {
    label: "Emerald",
    badge: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    swatch: "bg-emerald-500",
  },
  teal: {
    label: "Teal",
    badge: "border-teal-500/25 bg-teal-500/10 text-teal-700 dark:text-teal-400",
    swatch: "bg-teal-500",
  },
  sky: {
    label: "Sky",
    badge: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400",
    swatch: "bg-sky-500",
  },
  blue: {
    label: "Blue",
    badge: "border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-400",
    swatch: "bg-blue-500",
  },
  indigo: {
    label: "Indigo",
    badge: "border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
    swatch: "bg-indigo-500",
  },
  violet: {
    label: "Violet",
    badge: "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300",
    swatch: "bg-violet-500",
  },
  pink: {
    label: "Pink",
    badge: "border-pink-500/25 bg-pink-500/10 text-pink-700 dark:text-pink-400",
    swatch: "bg-pink-500",
  },
};

// How a role's color looks, from the palette or custom
export function rolePaint(color: string): { label: string; badge: Paint; swatch: Paint } {
  if (isCustomColor(color)) return { label: customColorLabel(color), badge: customPaints.softOutlined(color), swatch: customPaints.solid(color) };
  const { label, badge, swatch } = roleColors[color as keyof typeof roleColors] ?? roleColors.slate;
  return { label, badge: { className: badge }, swatch: { className: swatch } };
}
