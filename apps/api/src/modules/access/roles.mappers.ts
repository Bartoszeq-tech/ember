import { DEFAULT_ROLE_COLOR } from "@anymatch/contracts";
import type { Role } from "@anymatch/db";

export function toRoleDto(role: Role & { _id: unknown }, memberCount: number) {
  return {
    id: String(role._id),
    name: role.name,
    description: role.description,
    color: role.color ?? DEFAULT_ROLE_COLOR,
    permissions: role.permissions,
    system: role.system ?? false,
    memberCount,
  };
}
