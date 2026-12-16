// Hex mirrors of the admin theme tokens (apps/admin/src/app/globals.css); email clients don't support oklch
export const colors = {
  background: "#fbf8f5",
  card: "#ffffff",
  foreground: "#1f1712",
  muted: "#f4eee9",
  mutedForeground: "#6f625a",
  border: "#e9e0d8",
  primary: "#ea580c",
  primaryForeground: "#fffaf5",
  header: "#1f1712",
  headerForeground: "#fbf6f1",
  headerMuted: "#a8988c",
} as const;

export const fonts = {
  sans: "Inter, 'Segoe UI', Helvetica, Arial, sans-serif",
  heading: "'Bricolage Grotesque', Inter, 'Segoe UI', Helvetica, Arial, sans-serif",
} as const;

export const radius = "10px";

export const brand = {
  name: "Ember",
} as const;
