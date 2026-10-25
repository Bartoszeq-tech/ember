import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { InvitationsTable, InviteUserButton } from "@/features/users/components/invitations-table";

export const metadata: Metadata = { title: "Invitations" };

export default function InvitationsPage() {
  return (
    <>
      <PageHeader
        title="Invitations"
        description="People who haven't accepted yet. Links expire after 7 days."
        actions={<InviteUserButton />}
      />
      <InvitationsTable />
    </>
  );
}
