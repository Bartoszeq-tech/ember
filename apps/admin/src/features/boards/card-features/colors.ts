import { isCustomColor, LABEL_COLORS, type LabelColor } from "@ember/contracts";
import { customColorLabel, customPaints, type Paint } from "@/lib/colors";

// Colours of labels and of custom field options
const labelColors: Record<(typeof LABEL_COLORS)[number], { label: string; solid: string; soft: string }> = {
  green: { label: "Green", solid: "bg-emerald-500 text-white", soft: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300" },
  yellow: { label: "Yellow", solid: "bg-yellow-400 text-yellow-950", soft: "bg-yellow-400/25 text-yellow-900 dark:text-yellow-200" },
  orange: { label: "Orange", solid: "bg-orange-500 text-white", soft: "bg-orange-500/15 text-orange-800 dark:text-orange-300" },
  red: { label: "Red", solid: "bg-red-500 text-white", soft: "bg-red-500/15 text-red-800 dark:text-red-300" },
  purple: { label: "Purple", solid: "bg-violet-500 text-white", soft: "bg-violet-500/15 text-violet-800 dark:text-violet-300" },
  blue: { label: "Blue", solid: "bg-blue-500 text-white", soft: "bg-blue-500/15 text-blue-800 dark:text-blue-300" },
  sky: { label: "Sky", solid: "bg-sky-400 text-sky-950", soft: "bg-sky-400/20 text-sky-900 dark:text-sky-300" },
  lime: { label: "Lime", solid: "bg-lime-400 text-lime-950", soft: "bg-lime-400/25 text-lime-900 dark:text-lime-300" },
  pink: { label: "Pink", solid: "bg-pink-500 text-white", soft: "bg-pink-500/15 text-pink-800 dark:text-pink-300" },
  slate: { label: "Grey", solid: "bg-slate-500 text-white", soft: "bg-slate-500/15 text-slate-700 dark:text-slate-300" },
};

// How such a colour looks, from the palette or custom
export function labelPaint(color: LabelColor): { label: string; solid: Paint; soft: Paint } {
  if (isCustomColor(color)) return { label: customColorLabel(color), solid: customPaints.solid(color), soft: customPaints.soft(color) };
  const { label, solid, soft } = labelColors[color];
  return { label, solid: { className: solid }, soft: { className: soft } };
}

export const localId = () => Math.random().toString(36).slice(2, 10);
