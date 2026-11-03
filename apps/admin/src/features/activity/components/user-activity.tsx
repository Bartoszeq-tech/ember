"use client";

import { RequirePermission } from "@/features/access/components/require-permission";
import { useUser } from "@/features/users/components/user-boundary";
import { ActivityFeed } from "./activity-feed";

export function UserActivity() {
  const user = useUser();

  return (
    <RequirePermission permission="activity.view">
      <ActivityFeed
        userId={user.id}
        emptyDescription={`Sign-ins and changes made by or to ${user.name} will show up here.`}
      />
    </RequirePermission>
  );
}
