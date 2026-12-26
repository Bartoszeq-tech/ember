import { z } from "zod";

// A color picked by hand instead of from a palette. Always "#rrggbb" in lowercase, so equal colors are equal strings
export type CustomColor = `#${string}`;

const CUSTOM_COLOR_PATTERN = /^#[0-9a-f]{6}$/;

export const isCustomColor = (value: unknown): value is CustomColor => typeof value === "string" && CUSTOM_COLOR_PATTERN.test(value);

// One of a palette's named colors, or a custom one
export const colorFrom = <const Palette extends readonly [string, ...string[]]>(palette: Palette) =>
  z.union([z.enum(palette as unknown as [Palette[number], ...Palette[number][]]), z.custom<CustomColor>(isCustomColor, "Pick a color, like #3b82f6")]);
