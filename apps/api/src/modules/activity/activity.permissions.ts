import { registerPermissionGroup } from "../../core/rbac/permissions.js";

registerPermissionGroup({
  key: "activity",
  label: "Activity log",
  description: "Reviewing who changed what, and when",
  permissions: [
    {
      key: "activity.view",
      description: "View the activity log",
      tournamentScoped: true,
    },
  ],
});
