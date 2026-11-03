import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { RequirePermission } from "@/features/access/components/require-permission";
import { ActivityFeed } from "@/features/activity/components/activity-feed";

export const metadata: Metadata = { title: "Activity" };

export default function ActivityPage() {
  return (
    <RequirePermission permission="activity.view">
      <div className="flex flex-col gap-6">
        <PageHeader title="Activity" description="Sign-ins and changes across the whole platform." />
        <ActivityFeed />
      </div>
    </RequirePermission>
  );
}
