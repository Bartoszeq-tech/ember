import type { Metadata } from "next";
import { UserSecurity } from "@/features/users/components/user-security";

export const metadata: Metadata = { title: "User security" };

export default function UserSecurityPage() {
  return <UserSecurity />;
}
