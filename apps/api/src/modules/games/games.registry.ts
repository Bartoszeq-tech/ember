export type GameModule = {
  // Stable key stored on tournaments, never rename it once in use
  id: string;
  name: string;
  // Image URL, absolute or relative to the admin app
  icon: string;
};

const registry = new Map<string, GameModule>();

// Each game module registers itself at startup. The built-in list below stands in
// until modules are loaded dynamically.
export function registerGameModule(module: GameModule) {
  if (registry.has(module.id)) {
    throw new Error(`Game module "${module.id}" is already registered`);
  }
  registry.set(module.id, module);
}

export function getGameModule(id: string) {
  return registry.get(id);
}

export function listGameModules() {
  return [...registry.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const BUILT_IN_GAMES: GameModule[] = [
  { id: "valorant", name: "Valorant", icon: "/games/valorant.svg" },
  { id: "cs2", name: "Counter-Strike 2", icon: "/games/cs2.svg" },
  { id: "league-of-legends", name: "League of Legends", icon: "/games/league-of-legends.svg" },
  { id: "dota-2", name: "Dota 2", icon: "/games/dota-2.svg" },
  { id: "pubg", name: "PUBG: Battlegrounds", icon: "/games/pubg.svg" },
  { id: "chess", name: "Chess", icon: "/games/chess.svg" },
];

for (const game of BUILT_IN_GAMES) {
  registerGameModule(game);
}
