import type { CSSProperties } from "react";
import type { CustomColor } from "@ember/contracts";

// How an element gets its color: classes alone for a palette color, classes reading CSS variables for a custom one
export type Paint = { className: string; style?: CSSProperties };

type Rgb = [number, number, number];
export type Hsv = { h: number; s: number; v: number };

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];
// Roughly the popover and card surface of the dark theme
const DARK_SURFACE: Rgb = [38, 38, 38];

const toRgb = (hex: string): Rgb => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as Rgb;
const toHex = (rgb: Rgb) => `#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}` as CustomColor;
const mix = (from: Rgb, to: Rgb, amount: number) => from.map((channel, index) => channel + (to[index]! - channel) * amount) as Rgb;

// WCAG contrast ratio, 1 (same) to 21 (black on white)
function contrast(a: Rgb, b: Rgb) {
  const [light, dark] = [a, b]
    .map((rgb) => {
      const [r, g, bl] = rgb.map((channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      }) as Rgb;
      return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
    })
    .sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

// Moves a color toward black or white, only as far as it takes to reach the contrast
function shiftUntil(color: Rgb, toward: Rgb, against: Rgb, ratio: number) {
  for (let amount = 0; amount < 1; amount += 0.04) {
    const shifted = mix(color, toward, amount);
    if (contrast(shifted, against) >= ratio) return shifted;
  }
  return toward;
}

// Darkens a light color until white text reads on it, making it richer on the way: pale yellow turns gold, not olive
function deepen(hex: CustomColor): Rgb {
  const { h, s, v } = hexToHsv(hex);
  for (let amount = 0; amount < 1; amount += 0.02) {
    const deeper = toRgb(hsvToHex({ h, s: s < 0.08 ? s : Math.min(1, s + amount * 2), v: v * (1 - amount * 0.7) }));
    if (contrast(deeper, WHITE) >= 2.2) return deeper;
  }
  return BLACK;
}

const cache = new Map<string, CSSProperties>();

// The shades a custom color is used in. Text shades are worked out from the color, so any pick stays readable
function customVars(hex: CustomColor): CSSProperties {
  const cached = cache.get(hex);
  if (cached) return cached;
  const color = toRgb(hex);
  // Boards have white text on them, so very light colors are deepened a little there
  const board = deepen(hex);
  const vars = {
    "--custom": hex,
    "--custom-on": contrast(color, WHITE) >= 3 ? "#ffffff" : toHex(shiftUntil(color, BLACK, color, 7)),
    "--custom-ink": toHex(shiftUntil(color, BLACK, mix(WHITE, color, 0.15), 5)),
    "--custom-ink-dark": toHex(shiftUntil(color, WHITE, mix(DARK_SURFACE, color, 0.15), 6)),
    "--custom-board": toHex(board),
    "--custom-board-from": toHex(mix(board, WHITE, 0.12)),
    "--custom-board-to": toHex(mix(board, BLACK, 0.18)),
  } as CSSProperties;
  cache.set(hex, vars);
  return vars;
}

const customPaint = (className: string) => (hex: CustomColor): Paint => ({ className, style: customVars(hex) });

export const customPaints = {
  // Filled, with text on top
  solid: customPaint("bg-(--custom) text-(--custom-on)"),
  // A light tint with text in the color
  soft: customPaint("bg-(--custom)/15 text-(--custom-ink) dark:text-(--custom-ink-dark)"),
  softOutlined: customPaint("border-(--custom)/25 bg-(--custom)/10 text-(--custom-ink) dark:text-(--custom-ink-dark)"),
  board: customPaint("bg-linear-to-br from-(--custom-board-from) to-(--custom-board-to)"),
  boardSwatch: customPaint("bg-(--custom-board)"),
};

export const customColorLabel = (hex: CustomColor) => hex.toUpperCase();

export function hexToHsv(hex: string): Hsv {
  const [r, g, b] = toRgb(hex).map((channel) => channel / 255) as Rgb;
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  let h = 0;
  if (range) {
    if (max === r) h = ((g - b) / range + 6) % 6;
    else if (max === g) h = (b - r) / range + 2;
    else h = (r - g) / range + 4;
  }
  return { h: h * 60, s: max ? range / max : 0, v: max };
}

export function hsvToHex({ h, s, v }: Hsv) {
  const channel = (offset: number) => {
    const k = (offset + h / 60) % 6;
    return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return toHex([channel(5), channel(3), channel(1)]);
}
