"use client";

import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { useTournament } from "@/features/tournaments/components/tournament-boundary";
import { getGamePage } from "@/games";

// Renders the page contributed by the tournament's game module, if it has one
export function TournamentGamePage() {
  const tournament = useTournament();
  const Page = getGamePage(tournament.game);

  if (!Page) {
    notFound();
  }
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full" />}>
      <Page />
    </Suspense>
  );
}
