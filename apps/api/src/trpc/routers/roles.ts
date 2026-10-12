import { z } from "zod";
import {
  DEFAULT_ROLE_COLOR,
  ROLE_COLORS,
  RoleAssignmentModel,
  RoleModel,
  TournamentModel,
  type RoleColor,
} from "@anymatch/db";
import { TRPCError } from "@trpc/server";
import { auth } from "../../auth/index.js";
import { ALL_PERMISSIONS, listPermissionGroups } from "../../rbac/permissions.js";
import { router } from "../init.js";
import { permissionProcedure, protectedProcedure } from "../procedures.js";
import { objectId, permissionKey } from "../validators.js";

const manageProcedure = permissionProcedure("roles.manage");

const roleFields = z.object({
  name: z.string().trim().min(1).max(50),
  description: z.string().trim().max(200).default(""),
  color: z.enum(ROLE_COLORS).default(DEFAULT_ROLE_COLOR),
  permissions: z.array(z.union([z.literal(ALL_PERMISSIONS), permissionKey])),
});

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

export const rolesRouter = router({
  list: protectedProcedure.query(async () => {
    const [roles, counts] = await Promise.all([
      RoleModel.find().sort({ system: -1, name: 1 }).lean(),
      RoleAssignmentModel.aggregate<{ _id: unknown; users: string[] }>([
        { $group: { _id: "$role", users: { $addToSet: "$userId" } } },
      ]),
    ]);
    // Distinct users, so someone holding a role in several tournaments counts once
    const memberCounts = new Map(counts.map((count) => [String(count._id), count.users.length]));

    return roles.map((role) => toRole(role, memberCounts.get(String(role._id)) ?? 0));
  }),

  byId: protectedProcedure.input(z.object({ id: objectId })).query(async ({ input }) => {
    const role = await RoleModel.findById(input.id).lean();
    if (!role) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Role not found" });
    }
    const users = await RoleAssignmentModel.distinct("userId", { role: role._id });
    return toRole(role, users.length);
  }),

  permissionGroups: protectedProcedure.query(() => listPermissionGroups()),

  create: manageProcedure.input(roleFields).mutation(async ({ input }) => {
    const role = await RoleModel.create(input);
    return { id: String(role._id) };
  }),

  update: manageProcedure
    .input(roleFields.extend({ id: objectId }))
    .mutation(async ({ input: { id, ...fields } }) => {
      const role = await findEditableRole(id);
      role.set(fields);
      await role.save();
    }),

  delete: manageProcedure
    .input(z.object({ id: objectId }))
    .mutation(async ({ input }) => {
      const role = await findEditableRole(input.id);
      // Role first: if stripping assignments fails, leftovers point at nothing and grant nothing
      await role.deleteOne();
      await RoleAssignmentModel.deleteMany({ role: role._id });
    }),

  assign: manageProcedure
    .input(z.object({ userId: z.string().min(1), roleId: objectId, tournamentId: objectId.optional() }))
    .mutation(async ({ input }) => {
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
    }),

  unassign: manageProcedure
    .input(z.object({ assignmentId: objectId }))
    .mutation(async ({ input }) => {
      const assignment = await RoleAssignmentModel.findById(input.assignmentId).populate<{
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
    }),
});
