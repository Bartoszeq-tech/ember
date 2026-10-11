// Hex mirrors of the admin theme tokens (apps/admin/src/app/globals.css); email clients don't support oklch
export const colors = {
  background: "#fafafc",
  card: "#ffffff",
  foreground: "#0e0e18",
  muted: "#efeff5",
  mutedForeground: "#61626f",
  border: "#dddde5",
  primary: "#7d3df3",
  primaryForeground: "#fcfcfc",
  arena: "#0e0f16",
  arenaForeground: "#f6f6fa",
  arenaMuted: "#9c9dab",
} as const;

export const fonts = {
  sans: "Inter, 'Segoe UI', Helvetica, Arial, sans-serif",
  heading: "'Chakra Petch', 'Segoe UI', Helvetica, Arial, sans-serif",
} as const;

export const radius = "3px";

export const brand = {
  name: "AnyMatch",
} as const;
