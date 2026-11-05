import type { ComponentType } from "react";
import type { GameId } from "@anymatch/games";
import type { LucideIcon } from "lucide-react";

export type GameAdmin<TId extends GameId = GameId> = {
  id: TId;
  // Shown as a tab in the tournament sidebar at /tournaments/[id]/game
  page?: {
    title: string;
    icon: LucideIcon;
    // Loaded on demand so each game's UI is its own chunk
    load: () => Promise<{ default: ComponentType }>;
  };
};

// Keyed by game id; the key must match the module's own id
export type GameAdminMap = { [K in GameId]?: GameAdmin<K> };

export function defineGameAdmin<const T extends GameAdmin>(admin: T): T {
  return admin;
}
