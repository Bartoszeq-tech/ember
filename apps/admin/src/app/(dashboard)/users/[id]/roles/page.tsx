import type { Metadata } from "next";
import { UserRoles } from "@/features/access/components/user-roles";

export const metadata: Metadata = { title: "User roles" };

export default function UserRolesPage() {
  return <UserRoles />;
}
