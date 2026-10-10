import { z } from "zod";
import { RoleAssignmentModel, RoleModel, TournamentModel } from "@anymatch/db";
import { TRPCError } from "@trpc/server";
import { auth } from "../../auth/index.js";
import { ALL_PERMISSIONS, listPermissions } from "../../rbac/permissions.js";
import { ADMIN_ROLE_KEY } from "../../rbac/roles.js";
import { router } from "../init.js";
import { permissionProcedure, protectedProcedure } from "../procedures.js";
import { objectId, permissionKey } from "../validators.js";

const manageProcedure = permissionProcedure("roles.manage");

const roleFields = z.object({
  name: z.string().min(1),
  description: z.string().default(""),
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

function isDuplicateKeyError(error: unknown) {
  return (error as { code?: number }).code === 11000;
}

export const rolesRouter = router({
  list: protectedProcedure.query(async () => {
    const roles = await RoleModel.find().sort({ system: -1, name: 1 }).lean();
    return roles.map((role) => ({
      id: String(role._id),
      key: role.key,
      name: role.name,
      description: role.description,
      permissions: role.permissions,
      system: role.system,
    }));
  }),

  permissions: protectedProcedure.query(() => listPermissions()),

  create: manageProcedure
    .input(roleFields.extend({ key: z.string().regex(/^[a-z0-9-]+$/, "key must be lowercase alphanumeric with hyphens") }))
    .mutation(async ({ input }) => {
      try {
        const role = await RoleModel.create(input);
        return { id: String(role._id) };
      } catch (error) {
        if (isDuplicateKeyError(error)) {
          throw new TRPCError({ code: "CONFLICT", message: `Role "${input.key}" already exists` });
        }
        throw error;
      }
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
      await RoleAssignmentModel.deleteMany({ role: role._id });
      await role.deleteOne();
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
        role: { key: string } | null;
      }>("role", "key");
      if (!assignment) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      const isInstanceAdmin = assignment.role?.key === ADMIN_ROLE_KEY && assignment.tournament === null;
      if (isInstanceAdmin) {
        const adminCount = await RoleAssignmentModel.countDocuments({ role: assignment.role, tournament: null });
        if (adminCount <= 1) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Cannot remove the last administrator" });
        }
      }

      await assignment.deleteOne();
    }),
});
