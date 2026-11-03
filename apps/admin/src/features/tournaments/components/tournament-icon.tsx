"use client";

import { TrophyIcon } from "lucide-react";
import { GameIcon, iconShapeClass, type IconShape } from "@/features/games/components/game-icon";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import type { Tournament } from "@/trpc/types";

// Tournaments have no artwork of their own yet, so they borrow their game's icon
export function TournamentIcon({
  tournament,
  shape = "rounded",
  className,
}: {
  tournament: Pick<Tournament, "game">;
  shape?: IconShape;
  className?: string;
}) {
  const games = trpc.games.list.useQuery();
  const game = games.data?.find((candidate) => candidate.id === tournament.game);

  if (game) {
    return <GameIcon game={game} shape={shape} className={className} />;
  }
  return (
    <span
      className={cn("flex size-6 shrink-0 items-center justify-center bg-muted", iconShapeClass[shape], className)}
    >
      <TrophyIcon className="size-3.5 text-muted-foreground" />
    </span>
  );
}
