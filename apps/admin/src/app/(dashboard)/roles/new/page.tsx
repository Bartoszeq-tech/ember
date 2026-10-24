import type { Metadata } from "next";
import { RequirePermission } from "@/features/access/components/require-permission";
import { RoleEditor } from "@/features/roles/components/role-editor";

export const metadata: Metadata = { title: "New role" };

export default function NewRolePage() {
  return (
    <RequirePermission permission="roles.manage">
      <RoleEditor />
    </RequirePermission>
  );
}
