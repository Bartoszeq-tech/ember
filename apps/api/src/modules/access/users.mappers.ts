import { DEFAULT_ROLE_COLOR, type RoleColor } from "@ember/contracts";
import type { Role, RoleAssignment } from "@ember/db";

export type PopulatedAssignment = Omit<RoleAssignment, "role"> & {
  _id: unknown;
  role: (Pick<Role, "name" | "color"> & { _id: unknown }) | null;
};

export function toRoleAssignmentDtos(assignments: PopulatedAssignment[]) {
  return assignments.flatMap((assignment) =>
    assignment.role
      ? [
        {
          assignmentId: String(assignment._id),
          roleId: String(assignment.role._id),
          name: assignment.role.name,
          color: (assignment.role.color ?? DEFAULT_ROLE_COLOR) as RoleColor,
          assignedAt: assignment.createdAt.toISOString(),
        },
      ]
      : [],
  );
}
