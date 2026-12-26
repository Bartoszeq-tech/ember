import { DEFAULT_ROLE_COLOR, type RoleColor } from "@ember/contracts";
import type { Role } from "@ember/db";

export function toRoleDto(role: Role & { _id: unknown }, memberCount: number) {
  return {
    id: String(role._id),
    name: role.name,
    description: role.description,
    color: (role.color ?? DEFAULT_ROLE_COLOR) as RoleColor,
    permissions: role.permissions,
    system: role.system ?? false,
    memberCount,
  };
}
