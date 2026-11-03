import type { Metadata } from "next";
import { UserActivity } from "@/features/activity/components/user-activity";

export const metadata: Metadata = { title: "User activity" };

export default function UserActivityPage() {
  return <UserActivity />;
}
