import { ADMIN_ROLE_KEY, type RoleInput } from "@anymatch/contracts";
import {
  isDuplicateKeyError,
  RoleAssignmentModel,
  RoleModel,
  TournamentModel,
  withTransaction,
  type ClientSession,
} from "@anymatch/db";
import { audit, auditNoop, diff, targets } from "../../core/audit/index.js";
import { auth } from "../../core/auth/index.js";
import { ConflictError, InvalidOperationError, NotFoundError } from "../../core/errors.js";
import { toRoleDto } from "./roles.mappers.js";

async function findEditableRole(id: string, session?: ClientSession) {
  const role = await RoleModel.findById(id).session(session ?? null);
  if (!role) {
    throw new NotFoundError("Role");
  }
  if (role.system) {
    throw new InvalidOperationError("Built-in roles cannot be changed");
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
  const memberCounts = new Map(counts.map((count) => [String(count._id), count.users.length]));

  return roles.map((role) => toRoleDto(role, memberCounts.get(String(role._id)) ?? 0));
}

export async function getRole(id: string) {
  const role = await RoleModel.findById(id).lean();
  if (!role) {
    throw new NotFoundError("Role");
  }
  const users = await RoleAssignmentModel.distinct("userId", { role: role._id });
  return toRoleDto(role, users.length);
}

export async function createRole(input: RoleInput) {
  return withTransaction(async () => {
    const role = await new RoleModel(input).save();
    await audit("role.created", {
      target: targets.role(role),
      meta: { color: role.color, permissions: role.permissions },
    });
    return { id: String(role._id) };
  });
}

const auditedRoleFields = ["name", "description", "color", "permissions"] as const;

export async function updateRole(id: string, input: RoleInput) {
  await withTransaction(async () => {
    const role = await findEditableRole(id);
    const before = role.toObject();
    role.set(input);
    await role.save();

    const changes = diff(before, role.toObject(), [...auditedRoleFields]);
    if (changes.length) {
      await audit("role.updated", { target: targets.role(role), changes });
    } else {
      auditNoop();
    }
  });
}

export async function deleteRole(id: string) {
  await withTransaction(async (session) => {
    const role = await findEditableRole(id, session);
    await role.deleteOne();
    const { deletedCount } = await RoleAssignmentModel.deleteMany({ role: role._id }, { session });
    await audit("role.deleted", {
      target: targets.role(role),
      meta: { permissions: role.permissions, assignmentsRemoved: deletedCount },
    });
  });
}

export async function assignRole(input: { userId: string; roleId: string; tournamentId?: string }) {
  const ctx = await auth.$context;
  const [user, role, tournament] = await Promise.all([
    ctx.internalAdapter.findUserById(input.userId),
    RoleModel.findById(input.roleId, "name").lean(),
    input.tournamentId ? TournamentModel.findById(input.tournamentId, "name").lean() : null,
  ]);
  if (!user || !role || (input.tournamentId && !tournament)) {
    throw new NotFoundError("User, role or tournament");
  }

  try {
    return await withTransaction(async () => {
      const assignment = await new RoleAssignmentModel({
        userId: input.userId,
        role: input.roleId,
        tournament: input.tournamentId ?? null,
      }).save();
      await audit("role.assigned", {
        target: targets.user(user),
        tournamentId: input.tournamentId ?? null,
        meta: { role: targets.role(role), ...(tournament && { tournament: targets.tournament(tournament) }) },
      });
      return { id: String(assignment._id) };
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new ConflictError("User already has this role");
    }
    throw error;
  }
}

export async function unassignRole(assignmentId: string) {
  await withTransaction(async (session) => {
    const assignment = await RoleAssignmentModel.findById(assignmentId)
      .session(session)
      .populate<{ role: { _id: unknown; key?: string | null; name: string } | null }>("role", "key name");
    if (!assignment) {
      throw new NotFoundError("Role assignment");
    }

    const isInstanceAdmin = assignment.role?.key === ADMIN_ROLE_KEY && assignment.tournament === null;
    if (isInstanceAdmin) {
      await RoleModel.updateOne({ _id: assignment.role!._id }, { $set: { updatedAt: new Date() } }, { session });
      const adminCount = await RoleAssignmentModel.countDocuments({
        role: assignment.role!._id,
        tournament: null,
      }).session(session);
      if (adminCount <= 1) {
        throw new InvalidOperationError("Cannot remove the last administrator");
      }
    }

    await assignment.deleteOne();

    const [user, tournament] = await Promise.all([
      (await auth.$context).internalAdapter.findUserById(assignment.userId),
      assignment.tournament ? TournamentModel.findById(assignment.tournament, "name").lean() : null,
    ]);
    await audit("role.unassigned", {
      target: targets.user({ id: assignment.userId, name: user?.name }),
      tournamentId: assignment.tournament ? String(assignment.tournament) : null,
      meta: {
        ...(assignment.role && { role: targets.role(assignment.role) }),
        ...(tournament && { tournament: targets.tournament(tournament) }),
      },
    });
  });
}
