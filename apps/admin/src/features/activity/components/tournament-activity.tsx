"use client";

import { PageHeader } from "@/components/layout/page-header";
import { RequirePermission } from "@/features/access/components/require-permission";
import { useTournament } from "@/features/tournaments/components/tournament-boundary";
import { ActivityFeed } from "./activity-feed";

export function TournamentActivity() {
  const tournament = useTournament();

  return (
    <RequirePermission permission="activity.view" tournamentId={tournament.id}>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Activity log"
          description="Who changed what in this tournament, and when."
        />
        <ActivityFeed tournamentId={tournament.id} />
      </div>
    </RequirePermission>
  );
}
