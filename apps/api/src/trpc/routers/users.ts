import { z } from "zod";
import { DEFAULT_ROLE_COLOR, type RoleColor } from "@anymatch/contracts";
import { RoleAssignmentModel } from "@anymatch/db";
import { TRPCError } from "@trpc/server";
import { auth } from "../../auth/index.js";
import { router } from "../init.js";
import { permissionProcedure } from "../procedures.js";

type PopulatedAssignment = {
  _id: unknown;
  userId: string;
  role: { _id: unknown; name: string; color?: RoleColor } | null;
  tournament: { _id: unknown; name: string } | null;
  createdAt: Date;
};

// Fields added by the username and two-factor plugins, which the adapter's user type doesn't include
type PluginFields = { username?: string | null; twoFactorEnabled?: boolean | null };

const viewProcedure = permissionProcedure("users.view");

function findAssignments(filter: { userId?: string } = {}) {
  return RoleAssignmentModel.find(filter)
    .sort({ createdAt: 1 })
    .populate("role", "name color")
    .populate("tournament", "name")
    .lean<PopulatedAssignment[]>();
}

function toRoles(assignments: PopulatedAssignment[]) {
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

export const usersRouter = router({
  list: viewProcedure.query(async () => {
    const ctx = await auth.$context;
    const [users, assignments] = await Promise.all([
      ctx.internalAdapter.listUsers(undefined, undefined, { field: "createdAt", direction: "asc" }),
      findAssignments(),
    ]);

    return users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image ?? null,
      roles: toRoles(assignments.filter((assignment) => assignment.userId === user.id)),
    }));
  }),

  byId: viewProcedure.input(z.object({ id: z.string().min(1) })).query(async ({ input }) => {
    const ctx = await auth.$context;
    const [user, assignments] = await Promise.all([
      ctx.internalAdapter.findUserById(input.id),
      findAssignments({ userId: input.id }),
    ]);
    if (!user) {
      throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
    }
    const { username, twoFactorEnabled } = user as typeof user & PluginFields;

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      image: user.image ?? null,
      username: username ?? null,
      twoFactorEnabled: twoFactorEnabled ?? false,
      createdAt: new Date(user.createdAt).toISOString(),
      roles: toRoles(assignments),
    };
  }),
});
