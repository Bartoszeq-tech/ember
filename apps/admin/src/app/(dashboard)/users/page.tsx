import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { UsersTable } from "@/features/access/components/users-table";

export const metadata: Metadata = { title: "Users" };

export default function UsersPage() {
  return (
    <>
      <PageHeader title="Users" description="Everyone with an admin account and the roles they hold." />
      <UsersTable />
    </>
  );
}
