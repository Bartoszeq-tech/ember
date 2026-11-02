import { RoleAssignmentModel } from "@anymatch/db";
import { auth } from "../../core/auth/index.js";
import { NotFoundError } from "../../core/errors.js";
import { toRoleAssignmentDtos, type PopulatedAssignment } from "./users.mappers.js";

type PluginFields = { username?: string | null; displayUsername?: string | null; twoFactorEnabled?: boolean | null };

function findAssignments(filter: { userId?: string } = {}) {
  return RoleAssignmentModel.find(filter)
    .sort({ createdAt: 1 })
    .populate("role", "name color")
    .populate("tournament", "name")
    .lean<PopulatedAssignment[]>();
}

export async function listUsers() {
  const ctx = await auth.$context;
  const [users, assignments] = await Promise.all([
    ctx.internalAdapter.listUsers(undefined, undefined, { field: "createdAt", direction: "asc" }),
    findAssignments(),
  ]);

  return users.map((user) => {
    const { username, displayUsername, twoFactorEnabled } = user as typeof user & PluginFields;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      image: user.image ?? null,
      username: username ?? null,
      displayUsername: displayUsername ?? null,
      twoFactorEnabled: twoFactorEnabled ?? false,
      createdAt: new Date(user.createdAt).toISOString(),
      roles: toRoleAssignmentDtos(assignments.filter((assignment) => assignment.userId === user.id)),
    };
  });
}

export async function getUser(id: string) {
  const ctx = await auth.$context;
  const [user, assignments] = await Promise.all([
    ctx.internalAdapter.findUserById(id),
    findAssignments({ userId: id }),
  ]);
  if (!user) {
    throw new NotFoundError("User");
  }
  const { username, displayUsername, twoFactorEnabled } = user as typeof user & PluginFields;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    image: user.image ?? null,
    username: username ?? null,
    displayUsername: displayUsername ?? null,
    twoFactorEnabled: twoFactorEnabled ?? false,
    createdAt: new Date(user.createdAt).toISOString(),
    roles: toRoleAssignmentDtos(assignments),
  };
}
