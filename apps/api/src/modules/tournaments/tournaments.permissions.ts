import { registerPermissionGroup } from "../../core/rbac/permissions.js";

registerPermissionGroup({
  key: "tournaments",
  label: "Tournaments",
  description: "Creating tournaments and managing their details",
  permissions: [
    { key: "tournaments.create", description: "Create tournaments", tournamentScoped: false },
    { key: "tournaments.update", description: "Edit tournament details", tournamentScoped: true },
    { key: "tournaments.delete", description: "Delete tournaments", tournamentScoped: true },
  ],
});
