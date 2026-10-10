"use client";

import { createContext, useContext } from "react";
import Link from "next/link";
import { TrophyIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { hasErrorCode } from "@/trpc/errors";
import type { Tournament } from "@/trpc/types";
import { useCurrentTournament } from "../hooks/use-current-tournament";

const TournamentContext = createContext<Tournament | null>(null);

// The loaded tournament for pages rendered inside <TournamentBoundary>
export function useTournament() {
  const tournament = useContext(TournamentContext);
  if (!tournament) {
    throw new Error("useTournament must be used within a TournamentBoundary");
  }
  return tournament;
}

function TournamentNotFound() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <TrophyIcon />
        </EmptyMedia>
        <EmptyTitle>Tournament not found</EmptyTitle>
        <EmptyDescription>It may have been deleted, or the link is wrong.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button nativeButton={false} render={<Link href="/tournaments" />}>
          Back to tournaments
        </Button>
      </EmptyContent>
    </Empty>
  );
}

function TournamentSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-40" />
      </div>
      <Skeleton className="h-48 w-full" />
    </div>
  );
}

// Loads the tournament from the URL and handles loading / not-found states for every tournament page
export function TournamentBoundary({ children }: { children: React.ReactNode }) {
  const { tournament } = useCurrentTournament();

  if (tournament.isPending) {
    return <TournamentSkeleton />;
  }

  if (tournament.error) {
    return hasErrorCode(tournament.error, "NOT_FOUND") ? (
      <TournamentNotFound />
    ) : (
      <ErrorAlert error={tournament.error} />
    );
  }

  return <TournamentContext.Provider value={tournament.data}>{children}</TournamentContext.Provider>;
}
