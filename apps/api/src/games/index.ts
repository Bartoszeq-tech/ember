import { registerPermissionGroup } from "../core/rbac/permissions.js";
import { router } from "../core/trpc/init.js";
import cs2 from "./cs2/index.js";
import { routesOf, type GameServer, type GameServerMap } from "./define.js";

// The only place game server modules are listed
const servers = { cs2 } satisfies GameServerMap;

for (const server of Object.values(servers) as GameServer[]) {
  if (server.permissions) {
    const prefix = `game.${server.id}.`;
    const invalid = server.permissions.permissions.find((permission) => !permission.key.startsWith(prefix));
    if (invalid) {
      throw new Error(`Permission "${invalid.key}" of game "${server.id}" must start with "${prefix}"`);
    }
    registerPermissionGroup({ key: `game.${server.id}`, ...server.permissions });
  }
}

export const gameRoutes = router(routesOf(servers));
