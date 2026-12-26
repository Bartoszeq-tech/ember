import { BOARD_COLORS, isCustomColor, type BoardRole } from "@ember/contracts";
import { customColorLabel, customPaints, type Paint } from "@/lib/colors";

type BoardColorStyle = {
  label: string;
  // Board tiles and the board header band
  background: string;
  // Small round swatch in pickers
  swatch: string;
};

// Tailwind needs the full class names written out, so each color is spelled in full
const boardColors: Record<(typeof BOARD_COLORS)[number], BoardColorStyle> = {
  orange: { label: "Ember", background: "bg-linear-to-br from-orange-400 to-orange-600", swatch: "bg-orange-500" },
  amber: { label: "Amber", background: "bg-linear-to-br from-amber-300 to-amber-500", swatch: "bg-amber-400" },
  lime: { label: "Lime", background: "bg-linear-to-br from-lime-400 to-lime-600", swatch: "bg-lime-500" },
  emerald: { label: "Emerald", background: "bg-linear-to-br from-emerald-400 to-emerald-600", swatch: "bg-emerald-500" },
  teal: { label: "Teal", background: "bg-linear-to-br from-teal-400 to-teal-600", swatch: "bg-teal-500" },
  cyan: { label: "Cyan", background: "bg-linear-to-br from-cyan-400 to-cyan-600", swatch: "bg-cyan-500" },
  sky: { label: "Sky", background: "bg-linear-to-br from-sky-300 to-sky-500", swatch: "bg-sky-400" },
  blue: { label: "Blue", background: "bg-linear-to-br from-blue-400 to-blue-600", swatch: "bg-blue-500" },
  indigo: { label: "Indigo", background: "bg-linear-to-br from-indigo-400 to-indigo-600", swatch: "bg-indigo-500" },
  violet: { label: "Violet", background: "bg-linear-to-br from-violet-400 to-violet-600", swatch: "bg-violet-500" },
  fuchsia: { label: "Fuchsia", background: "bg-linear-to-br from-fuchsia-400 to-fuchsia-600", swatch: "bg-fuchsia-500" },
  pink: { label: "Pink", background: "bg-linear-to-br from-pink-400 to-pink-600", swatch: "bg-pink-500" },
  rose: { label: "Rose", background: "bg-linear-to-br from-rose-400 to-rose-600", swatch: "bg-rose-500" },
  red: { label: "Red", background: "bg-linear-to-br from-red-500 to-red-700", swatch: "bg-red-600" },
  slate: { label: "Slate", background: "bg-linear-to-br from-slate-500 to-slate-700", swatch: "bg-slate-600" },
  stone: { label: "Stone", background: "bg-linear-to-br from-stone-500 to-stone-700", swatch: "bg-stone-600" },
};

// How a board's color looks, from the palette or custom
export function boardPaint(color: string): { label: string; background: Paint; swatch: Paint } {
  if (isCustomColor(color)) {
    return { label: customColorLabel(color), background: customPaints.board(color), swatch: customPaints.boardSwatch(color) };
  }
  const { label, background, swatch } = boardColors[color as keyof typeof boardColors] ?? boardColors.slate;
  return { label, background: { className: background }, swatch: { className: swatch } };
}

export const boardRoles: Record<BoardRole, { label: string; description: string }> = {
  admin: { label: "Admin", description: "Can change board settings and manage members" },
  member: { label: "Member", description: "Can work on the board" },
  observer: { label: "Observer", description: "Can view the board, but not change it" },
};
