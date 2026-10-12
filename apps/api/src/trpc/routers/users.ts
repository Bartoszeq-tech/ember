import { DEFAULT_ROLE_COLOR, RoleAssignmentModel, type RoleColor } from "@anymatch/db";
import { auth } from "../../auth/index.js";
import { router } from "../init.js";
import { permissionProcedure } from "../procedures.js";

type PopulatedAssignment = {
  _id: unknown;
  userId: string;
  role: { _id: unknown; name: string; color?: RoleColor } | null;
  tournament: { _id: unknown; name: string } | null;
};

export const usersRouter = router({
  list: permissionProcedure("users.view").query(async () => {
    const ctx = await auth.$context;
    const [users, assignments] = await Promise.all([
      ctx.internalAdapter.listUsers(undefined, undefined, { field: "createdAt", direction: "asc" }),
      RoleAssignmentModel.find()
        .populate("role", "name color")
        .populate("tournament", "name")
        .lean<PopulatedAssignment[]>(),
    ]);

    return users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image ?? null,
      roles: assignments
        .filter((assignment) => assignment.userId === user.id && assignment.role)
        .map((assignment) => ({
          assignmentId: String(assignment._id),
          name: assignment.role!.name,
          color: assignment.role!.color ?? DEFAULT_ROLE_COLOR,
          tournament: assignment.tournament
            ? { id: String(assignment.tournament._id), name: assignment.tournament.name }
            : null,
        })),
    }));
  }),
});
