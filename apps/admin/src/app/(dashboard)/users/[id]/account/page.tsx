import type { Metadata } from "next";
import { UserAccount } from "@/features/users/components/user-account";

export const metadata: Metadata = { title: "User account" };

export default function UserAccountPage() {
  return <UserAccount />;
}
