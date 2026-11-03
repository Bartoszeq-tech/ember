import type { Metadata } from "next";
import { ActivityFeed } from "@/features/activity/components/activity-feed";

export const metadata: Metadata = { title: "Activity" };

export default function AccountActivityPage() {
  return <ActivityFeed mine emptyDescription="Your sign-ins and the changes you make will show up here." />;
}
