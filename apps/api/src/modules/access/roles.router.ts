import { z } from "zod";
import { ALL_PERMISSIONS, DEFAULT_ROLE_COLOR, objectId, roleInput } from "@anymatch/contracts";
import { listPermissionGroups } from "../../core/rbac/permissions.js";
import { permissionKey } from "../../core/rbac/validators.js";
import { router } from "../../core/trpc/init.js";
import { permissionProcedure, protectedProcedure } from "../../core/trpc/procedures.js";
import "./access.permissions.js";
import {
  assignRole,
  createRole,
  deleteRole,
  getRole,
  listRoles,
  unassignRole,
  updateRole,
} from "./roles.service.js";

const viewProcedure = permissionProcedure("roles.view");
const manageProcedure = permissionProcedure("roles.manage");

const roleFields = roleInput.extend({
  description: roleInput.shape.description.default(""),
  color: roleInput.shape.color.default(DEFAULT_ROLE_COLOR),
  permissions: z.array(z.union([z.literal(ALL_PERMISSIONS), permissionKey])),
});

export const rolesRouter = router({
  list: viewProcedure.query(() => listRoles()),

  byId: viewProcedure.input(z.object({ id: objectId })).query(({ input }) => getRole(input.id)),

  permissionGroups: protectedProcedure.query(() => listPermissionGroups()),

  create: manageProcedure.input(roleFields).mutation(({ input }) => createRole(input)),

  update: manageProcedure
    .input(roleFields.extend({ id: objectId }))
    .mutation(({ input: { id, ...fields } }) => updateRole(id, fields)),

  delete: manageProcedure.input(z.object({ id: objectId })).mutation(({ input }) => deleteRole(input.id)),

  assign: manageProcedure
    .input(z.object({ userId: z.string().min(1), roleId: objectId, tournamentId: objectId.optional() }))
    .mutation(({ input }) => assignRole(input)),

  unassign: manageProcedure
    .input(z.object({ assignmentId: objectId }))
    .mutation(({ input }) => unassignRole(input.assignmentId)),
});
