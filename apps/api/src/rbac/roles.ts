import { RoleAssignmentModel, RoleModel } from "@anymatch/db";
import { auth } from "../auth/index.js";
import { ALL_PERMISSIONS } from "./permissions.js";

export const ADMIN_ROLE_KEY = "admin";

const systemRoles = [
  {
    key: ADMIN_ROLE_KEY,
    name: "Administrator",
    description: "Full access to everything",
    permissions: [ALL_PERMISSIONS],
  },
  {
    key: "organizer",
    name: "Organizer",
    description: "Creates and runs tournaments",
    permissions: ["tournaments.create", "tournaments.update", "tournaments.delete"],
  },
  {
    key: "staff",
    name: "Staff",
    description: "Helps run a tournament; usually assigned per tournament",
    permissions: ["tournaments.update"],
  },
];
