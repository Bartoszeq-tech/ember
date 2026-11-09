export type GameDefinition = {
  // Stable key stored on tournaments, never rename it once in use
  id: string;
  name: string;
  // One or two sentences shown on the module's store card
  description: string;
  // Studio behind the game itself, not the module
  developer?: string;
  // Short genre and format labels, e.g. "FPS" or "5v5"
  tags?: readonly string[];
  // Semver of the module, bumped when its tournament features change
  version: string;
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
