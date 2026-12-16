import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { CreateRoleButton, RolesTable } from "@/features/roles/components/roles-table";

export const metadata: Metadata = { title: "Roles" };

export default function RolesPage() {
  return (
    <>
      <PageHeader
        title="Roles"
        description="Roles bundle permissions. Assign them to users to control what they can do."
        actions={<CreateRoleButton />}
      />
      <RolesTable />
    </>
  );
}
