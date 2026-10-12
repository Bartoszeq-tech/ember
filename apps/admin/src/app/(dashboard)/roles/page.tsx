import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { CreateRoleButton, RolesTable } from "@/features/access/components/roles-table";

export const metadata: Metadata = { title: "Roles" };

export default function RolesPage() {
  return (
    <>
      <PageHeader
        title="Roles"
        description="Roles bundle permissions and can be granted instance-wide or per tournament."
        actions={<CreateRoleButton />}
      />
      <RolesTable />
    </>
  );
}
