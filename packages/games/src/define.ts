export type GameDefinition = {
  // Stable key stored on tournaments, never rename it once in use
  id: string;
  name: string;
  // Image URL, absolute or relative to the admin app
  icon: string;
  // Single-color glyph on a transparent background, used as the banner watermark
  mark?: string;
  // CSS colors for the default tournament banner gradient; games without one get a stable theme color
  banner?: { from: string; to: string };
};

export function defineGame<const T extends GameDefinition>(game: T): T {
  return game;
}
