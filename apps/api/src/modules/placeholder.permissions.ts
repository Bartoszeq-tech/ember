import { registerPermissionGroup } from "../core/rbac/permissions.js";

registerPermissionGroup({
  key: "test1",
  label: "Test 1",
  description: "Test 1 permissions",
  permissions: [
    { key: "test1.create", description: "Create test 1", tournamentScoped: false },
    { key: "test1.update", description: "Edit test 1 details", tournamentScoped: true },
    { key: "test1.delete", description: "Delete test 1", tournamentScoped: true },
  ],
});

registerPermissionGroup({
  key: "test2",
  label: "Test 2",
  description: "Test 2 permissions",
  permissions: [
    { key: "test2.create", description: "Create test 2", tournamentScoped: false },
    { key: "test2.update", description: "Edit test 2 details", tournamentScoped: true },
    { key: "test2.delete", description: "Delete test 2", tournamentScoped: true },
  ],
});
