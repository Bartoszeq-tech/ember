export type PermissionDefinition = {
  key: string;
  description: string;
  tournamentScoped: boolean;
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

const registry = new Map<string, PermissionDefinition>();
const groups = new Map<string, PermissionGroup>();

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
