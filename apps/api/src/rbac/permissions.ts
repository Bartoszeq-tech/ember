export type PermissionDefinition = {
  key: string;
  description: string;
  tournamentScoped: boolean;
};

// Granting this in a role grants every registered permission
export const ALL_PERMISSIONS = "*";

const registry = new Map<string, PermissionDefinition>();

// Modules and themes call this at startup to add their own permissions
export function registerPermissions(definitions: PermissionDefinition[]) {
  for (const definition of definitions) {
    if (registry.has(definition.key)) {
      throw new Error(`Permission "${definition.key}" is already registered`);
    }
    registry.set(definition.key, definition);
  }
}

export function getPermission(key: string): PermissionDefinition | undefined {
  return registry.get(key);
}

export function listPermissions(): PermissionDefinition[] {
  return [...registry.values()];
}

registerPermissions([
  { key: "users.view", description: "View users and their roles", tournamentScoped: false },
  { key: "roles.manage", description: "Create, edit and assign roles", tournamentScoped: false },
  { key: "tournaments.create", description: "Create tournaments", tournamentScoped: false },
  { key: "tournaments.update", description: "Edit tournament details", tournamentScoped: true },
  { key: "tournaments.delete", description: "Delete tournaments", tournamentScoped: true },
]);
