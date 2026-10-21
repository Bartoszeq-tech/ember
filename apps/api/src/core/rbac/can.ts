import { ALL_PERMISSIONS } from "@anymatch/contracts";
import { RoleAssignmentModel } from "@anymatch/db";
import { getPermission, type PermissionDefinition } from "./permissions.js";

type Ref = string | { id: string };

export type Grant = {
  permissions: string[];
  tournamentId: string | null;
};

const toId = (ref: Ref) => (typeof ref === "string" ? ref : ref.id);

export function grantsPermission(
  grants: Grant[],
  permission: PermissionDefinition,
  tournamentId?: string,
): boolean {
  return grants.some((grant) => {
    const inScope =
      grant.tournamentId === null ||
      (permission.tournamentScoped && grant.tournamentId === tournamentId);

    return inScope && (grant.permissions.includes(ALL_PERMISSIONS) || grant.permissions.includes(permission.key));
  });
}

async function loadGrants(userId: string, tournamentId?: string): Promise<Grant[]> {
  const assignments = await RoleAssignmentModel.find({
    userId,
    tournament: { $in: tournamentId ? [null, tournamentId] : [null] },
  })
    .populate<{ role: { permissions: string[] } | null }>("role", "permissions")
    .lean();

  return assignments.flatMap((assignment) =>
    assignment.role
      ? [{ permissions: assignment.role.permissions, tournamentId: assignment.tournament?.toString() ?? null }]
      : [],
  );
}

export async function can(
  user: Ref | null | undefined,
  permission: string,
  tournament?: Ref,
): Promise<boolean> {
  const definition = getPermission(permission);
  if (!definition) {
    throw new Error(`Unknown permission "${permission}"`);
  }

  if (!user) {
    return false;
  }

  const tournamentId = tournament ? toId(tournament) : undefined;
  const grants = await loadGrants(toId(user), tournamentId);
  return grantsPermission(grants, definition, tournamentId);
}
