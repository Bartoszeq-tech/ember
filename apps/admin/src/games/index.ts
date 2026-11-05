import { lazy, type ComponentType } from "react";
import cs2 from "./cs2";
import type { GameAdmin, GameAdminMap } from "./define";

// The only place admin game modules are listed
const admins = { cs2 } satisfies GameAdminMap;

const registry = new Map<string, GameAdmin>(Object.values(admins).map((admin) => [admin.id, admin]));

const pages = new Map<string, ComponentType>(
  Object.values(admins).flatMap((admin) => (admin.page ? [[admin.id, lazy(admin.page.load)]] : [])),
);

export function getGameAdmin(gameId: string | undefined) {
  return gameId ? registry.get(gameId) : undefined;
}

export function getGamePage(gameId: string) {
  return pages.get(gameId);
}
