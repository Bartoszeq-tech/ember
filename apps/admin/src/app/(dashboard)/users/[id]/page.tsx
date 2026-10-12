import type { Metadata } from "next";
import { UserOverview } from "@/features/access/components/user-overview";

export const metadata: Metadata = { title: "User" };

export default function UserPage() {
  return <UserOverview />;
}
