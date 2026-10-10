import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { PermissionCheck } from "@/features/access/components/permission-check";
import { RolesList } from "@/features/access/components/roles-list";

export const metadata: Metadata = { title: "Roles" };

export default function RolesPage() {
  return (
    <>
      <PageHeader title="Roles" description="Roles bundle permissions and can be granted instance-wide or per tournament." />
      <PermissionCheck />
      <RolesList />
    </>
  );
}
