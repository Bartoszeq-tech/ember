"use client";

import { PageHeader } from "@/components/layout/page-header";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useTournament } from "@/features/tournaments/components/tournament-boundary";
import { trpc } from "@/trpc/client";

export default function Cs2Page() {
  const tournament = useTournament();
  const overview = trpc.game.cs2.overview.useQuery({ tournamentId: tournament.id });

  return (
    <>
      <PageHeader title="Counter-Strike 2" description="Game-specific tools for this tournament." />
      <Card>
        <CardHeader>
          <CardTitle>Game module</CardTitle>
          <CardDescription>Served by the CS2 game module's own API routes</CardDescription>
        </CardHeader>
        <CardContent>
          {overview.error ? (
            <ErrorAlert error={overview.error} />
          ) : overview.isPending ? (
            <Skeleton className="h-5 w-48" />
          ) : (
            <p className="text-sm">{overview.data.tournamentName}</p>
          )}
        </CardContent>
      </Card>
    </>
  );
}
