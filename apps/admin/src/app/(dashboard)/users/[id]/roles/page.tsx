import type { Metadata } from "next";
import { UserRoles } from "@/features/users/components/user-roles";

export const metadata: Metadata = { title: "User roles" };

export default function UserRolesPage() {
  return <UserRoles />;
}
