"use client";

import { TrophyIcon } from "lucide-react";
import { GameIcon, iconShapeClass, type IconShape } from "@/features/games/components/game-icon";
import { useGame } from "@/features/games/hooks/use-game";
import { cn } from "@/lib/utils";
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
  const game = useGame(tournament.game);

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
