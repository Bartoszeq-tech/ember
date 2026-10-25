import type { Metadata } from "next";
import { RequirePermission } from "@/features/access/components/require-permission";
import { InviteUserForm } from "@/features/users/components/invite-user-form";

export const metadata: Metadata = { title: "Invite user" };

export default function InviteUserPage() {
  return (
    <RequirePermission permission="users.manage">
      <InviteUserForm />
    </RequirePermission>
  );
}
