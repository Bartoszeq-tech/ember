import { DEFAULT_ROLE_COLOR } from "@anymatch/contracts";
import type { Role, RoleAssignment, Tournament } from "@anymatch/db";

export type PopulatedAssignment = Omit<RoleAssignment, "role" | "tournament"> & {
  _id: unknown;
  role: (Pick<Role, "name" | "color"> & { _id: unknown }) | null;
  tournament: (Pick<Tournament, "name"> & { _id: unknown }) | null;
};

export function toRoleAssignmentDtos(assignments: PopulatedAssignment[]) {
  return assignments.flatMap((assignment) =>
    assignment.role
      ? [
        {
          assignmentId: String(assignment._id),
          roleId: String(assignment.role._id),
          name: assignment.role.name,
          color: assignment.role.color ?? DEFAULT_ROLE_COLOR,
          tournament: assignment.tournament
            ? { id: String(assignment.tournament._id), name: assignment.tournament.name }
            : null,
          assignedAt: assignment.createdAt.toISOString(),
        },
      ]
      : [],
  );
}
