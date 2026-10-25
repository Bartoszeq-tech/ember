import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { InvitationsButton, InviteUserButton } from "@/features/users/components/invitations-table";
import { UsersTable } from "@/features/users/components/users-table";

export const metadata: Metadata = { title: "Users" };

export default function UsersPage() {
  return (
    <>
      <PageHeader
        title="Users"
        description="Everyone with an admin account and the roles they hold."
        actions={
          <>
            <InvitationsButton />
            <InviteUserButton />
          </>
        }
      />
      <UsersTable />
    </>
  );
}
