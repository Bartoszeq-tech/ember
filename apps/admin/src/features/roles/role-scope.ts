import { ALL_PERMISSIONS } from "@anymatch/contracts";
import type { PermissionGroup } from "@/trpc/types";

// Which kinds of permissions a role grants, so callers know where assigning it makes sense
export function summarizeRoleScope(role: { permissions: string[] }, groups: PermissionGroup[]) {
  const granted = new Set(role.permissions);
  const fullAccess = granted.has(ALL_PERMISSIONS);
  const permissions = groups
    .flatMap((group) => group.permissions)
    .filter((permission) => fullAccess || granted.has(permission.key));

  return {
    hasInstance: permissions.some((permission) => !permission.tournamentScoped),
    hasTournament: permissions.some((permission) => permission.tournamentScoped),
  };
}
