import { DEFAULT_ROLE_COLOR, type RoleColor, type RoleInput } from "@anymatch/contracts";
import { RoleAssignmentModel, RoleModel, TournamentModel } from "@anymatch/db";
import { TRPCError } from "@trpc/server";
import { auth } from "../../core/auth/index.js";

type RoleDocument = {
  _id: unknown;
  name: string;
  description: string;
  color?: RoleColor | null;
  permissions: string[];
  system?: boolean | null;
};

function toRole(role: RoleDocument, memberCount: number) {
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

function isDuplicateKeyError(error: unknown) {
  return (error as { code?: number }).code === 11000;
}

async function findEditableRole(id: string) {
  const role = await RoleModel.findById(id);
  if (!role) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Role not found" });
  }
  if (role.system) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Built-in roles cannot be changed" });
  }
  return role;
}

export async function listRoles() {
  const [roles, counts] = await Promise.all([
    RoleModel.find().sort({ system: -1, name: 1 }).lean(),
    RoleAssignmentModel.aggregate<{ _id: unknown; users: string[] }>([
      { $group: { _id: "$role", users: { $addToSet: "$userId" } } },
    ]),
  ]);
  // Distinct users, so someone holding a role in several tournaments counts once
  const memberCounts = new Map(counts.map((count) => [String(count._id), count.users.length]));

  return roles.map((role) => toRole(role, memberCounts.get(String(role._id)) ?? 0));
}

export async function getRole(id: string) {
  const role = await RoleModel.findById(id).lean();
  if (!role) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Role not found" });
  }
  const users = await RoleAssignmentModel.distinct("userId", { role: role._id });
  return toRole(role, users.length);
}

export async function createRole(input: RoleInput) {
  const role = await RoleModel.create(input);
  return { id: String(role._id) };
}

export async function updateRole(id: string, input: RoleInput) {
  const role = await findEditableRole(id);
  role.set(input);
  await role.save();
}

export async function deleteRole(id: string) {
  const role = await findEditableRole(id);
  // Role first: if stripping assignments fails, leftovers point at nothing and grant nothing
  await role.deleteOne();
  await RoleAssignmentModel.deleteMany({ role: role._id });
}

export async function assignRole(input: { userId: string; roleId: string; tournamentId?: string }) {
  const ctx = await auth.$context;
  const [user, role, tournament] = await Promise.all([
    ctx.internalAdapter.findUserById(input.userId),
    RoleModel.exists({ _id: input.roleId }),
    input.tournamentId ? TournamentModel.exists({ _id: input.tournamentId }) : true,
  ]);
  if (!user || !role || !tournament) {
    throw new TRPCError({ code: "NOT_FOUND", message: "User, role or tournament not found" });
  }

  try {
    const assignment = await RoleAssignmentModel.create({
      userId: input.userId,
      role: input.roleId,
      tournament: input.tournamentId ?? null,
    });
    return { id: String(assignment._id) };
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new TRPCError({ code: "CONFLICT", message: "User already has this role" });
    }
    throw error;
  }
}

export async function unassignRole(assignmentId: string) {
  const assignment = await RoleAssignmentModel.findById(assignmentId).populate<{
    role: { _id: unknown; system?: boolean | null } | null;
  }>("role", "system");
  if (!assignment) {
    throw new TRPCError({ code: "NOT_FOUND" });
  }

  // Administrator is the only built-in role
  const isInstanceAdmin = assignment.role?.system === true && assignment.tournament === null;
  if (isInstanceAdmin) {
    const adminCount = await RoleAssignmentModel.countDocuments({ role: assignment.role!._id, tournament: null });
    if (adminCount <= 1) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Cannot remove the last administrator" });
    }
  }

  await assignment.deleteOne();
}
