import { ALL_PERMISSIONS } from "@ember/contracts";
import { RoleAssignmentModel } from "@ember/db";
import { getPermission, listPermissions, type PermissionDefinition } from "./permissions.js";

type Ref = string | { id: string };

const toId = (ref: Ref) => (typeof ref === "string" ? ref : ref.id);

export function grantsPermission(grants: string[][], permission: PermissionDefinition): boolean {
  return grants.some((permissions) => permissions.includes(ALL_PERMISSIONS) || permissions.includes(permission.key));
}

async function loadGrants(userId: string): Promise<string[][]> {
  const assignments = await RoleAssignmentModel.find({ userId })
    .populate<{ role: { permissions: string[] } | null }>("role", "permissions")
    .lean();

  return assignments.flatMap((assignment) => (assignment.role ? [assignment.role.permissions] : []));
}

export async function can(user: Ref | null | undefined, permission: string): Promise<boolean> {
  const definition = getPermission(permission);
  if (!definition) {
    throw new Error(`Unknown permission "${permission}"`);
  }

  if (!user) {
    return false;
  }

  return grantsPermission(await loadGrants(toId(user)), definition);
}

export async function listGrantedPermissions(user: Ref) {
  const grants = await loadGrants(toId(user));
  return listPermissions()
    .filter((permission) => grantsPermission(grants, permission))
    .map(({ key }) => key);
}
