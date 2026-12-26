import { registerPermissionGroup } from "../../core/rbac/permissions.js";

registerPermissionGroup({
  key: "instance",
  label: "Instance",
  description: "Platform-wide configuration",
  permissions: [
    { key: "instance.settings.manage", description: "Change instance settings" },
    {
      // Separate, because whoever controls a sign-in provider can sign in as anyone
      key: "instance.access.manage",
      description: "Change how people sign in. Treat it like full access: it can be used to get into any account",
    },
  ],
});
