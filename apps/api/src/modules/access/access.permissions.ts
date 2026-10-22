import { registerPermissionGroup } from "../../core/rbac/permissions.js";

registerPermissionGroup({
  key: "access",
  label: "Users & roles",
  description: "Who can sign in to the admin panel and what they can do",
  permissions: [
    { key: "users.view", description: "View users and their roles", tournamentScoped: false },
    { key: "users.manage", description: "Create, edit and delete users", tournamentScoped: false },
    { key: "roles.view", description: "View roles", tournamentScoped: false },
    { key: "roles.manage", description: "Create, edit and assign roles", tournamentScoped: false },
  ],
});
