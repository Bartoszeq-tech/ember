import { GENERIC_GAME_ID, games, type GameDefinition } from "@anymatch/games";

const registry = new Map<string, GameDefinition>();

for (const game of games) {
  if (registry.has(game.id)) {
    throw new Error(`Game "${game.id}" is defined twice`);
  }
  registry.set(game.id, game);
}

export function getGame(id: string) {
  return registry.get(id);
}

export function listGames() {
  return [...registry.values()].sort(
    (a, b) => Number(a.id === GENERIC_GAME_ID) - Number(b.id === GENERIC_GAME_ID) || a.name.localeCompare(b.name),
  );
}
