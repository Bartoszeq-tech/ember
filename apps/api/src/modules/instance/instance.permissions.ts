import { registerPermissionGroup } from "../../core/rbac/permissions.js";

registerPermissionGroup({
  key: "instance",
  label: "Instance",
  description: "Platform-wide configuration",
  permissions: [{ key: "instance.settings.manage", description: "Change instance settings", tournamentScoped: false }],
});
