import { registerPermissionGroup } from "../../core/rbac/permissions.js";

// Everyone signed in can create boards and work on the ones they belong to; these are app-wide overrides
registerPermissionGroup({
  key: "boards",
  label: "Boards",
  description: "Access to boards the user isn't a member of",
  permissions: [
    { key: "boards.manage", description: "See, open, edit and delete every board, and manage its members" },
  ],
});
