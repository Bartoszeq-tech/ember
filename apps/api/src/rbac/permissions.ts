export type PermissionDefinition = {
  key: string;
  description: string;
  tournamentScoped: boolean;
  // Key of the group (module) that registered this permission
  group: string;
};

export type PermissionGroupDefinition = {
  key: string;
  label: string;
  description: string;
  permissions: Omit<PermissionDefinition, "group">[];
};

export type PermissionGroup = Omit<PermissionGroupDefinition, "permissions"> & {
  permissions: PermissionDefinition[];
};

// Granting this in a role grants every registered permission
export const ALL_PERMISSIONS = "*";

const registry = new Map<string, PermissionDefinition>();
const groups = new Map<string, PermissionGroup>();

// Each module (core feature, plugin or theme) registers its permissions as one group at startup,
// so the admin UI can show everything a module controls in one place
export function registerPermissionGroup({ permissions, ...group }: PermissionGroupDefinition) {
  if (groups.has(group.key)) {
    throw new Error(`Permission group "${group.key}" is already registered`);
  }

  const definitions = permissions.map((permission) => ({ ...permission, group: group.key }));
  for (const definition of definitions) {
    if (registry.has(definition.key)) {
      throw new Error(`Permission "${definition.key}" is already registered`);
    }
  }

  for (const definition of definitions) {
    registry.set(definition.key, definition);
  }
  groups.set(group.key, { ...group, permissions: definitions });
}

export function getPermission(key: string): PermissionDefinition | undefined {
  return registry.get(key);
}

export function listPermissions(): PermissionDefinition[] {
  return [...registry.values()];
}

export function listPermissionGroups(): PermissionGroup[] {
  return [...groups.values()];
}

registerPermissionGroup({
  key: "access",
  label: "Users & roles",
  description: "Who can sign in to the admin panel and what they can do",
  permissions: [
    { key: "users.view", description: "View users and their roles", tournamentScoped: false },
    { key: "roles.manage", description: "Create, edit and assign roles", tournamentScoped: false },
  ],
});

registerPermissionGroup({
  key: "tournaments",
  label: "Tournaments",
  description: "Creating tournaments and managing their details",
  permissions: [
    { key: "tournaments.create", description: "Create tournaments", tournamentScoped: false },
    { key: "tournaments.update", description: "Edit tournament details", tournamentScoped: true },
    { key: "tournaments.delete", description: "Delete tournaments", tournamentScoped: true },
  ],
});

registerPermissionGroup({
  key: "test1",
  label: "Test 1",
  description: "Test 1 permissions",
  permissions: [
    { key: "test1.create", description: "Create test 1", tournamentScoped: false },
    { key: "test1.update", description: "Edit test 1 details", tournamentScoped: true },
    { key: "test1.delete", description: "Delete test 1", tournamentScoped: true },
  ],
});

registerPermissionGroup({
  key: "test2",
  label: "Test 2",
  description: "Test 2 permissions",
  permissions: [
    { key: "test2.create", description: "Create test 2", tournamentScoped: false },
    { key: "test2.update", description: "Edit test 2 details", tournamentScoped: true },
    { key: "test2.delete", description: "Delete test 2", tournamentScoped: true },
  ],
});
