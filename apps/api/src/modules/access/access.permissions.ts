import { registerPermissionGroup } from "../../core/rbac/permissions.js";

registerPermissionGroup({
  key: "access",
  label: "Users & roles",
  description: "Who can sign in to the admin panel and what they can do",
  permissions: [
    { key: "users.view", description: "View users and their roles" },
    { key: "users.manage", description: "Create, edit and delete users" },
    { key: "roles.view", description: "View roles" },
    { key: "roles.manage", description: "Create, edit and assign roles" },
  ],
});
