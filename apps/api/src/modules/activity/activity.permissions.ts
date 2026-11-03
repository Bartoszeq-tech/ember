import { registerPermissionGroup } from "../../core/rbac/permissions.js";

registerPermissionGroup({
  key: "activity",
  label: "Activity log",
  description: "Reviewing who changed what, and when",
  permissions: [
    {
      key: "activity.view",
      description: "View the activity log. Granted for a tournament, it covers only that tournament's events",
      tournamentScoped: true,
    },
  ],
});
