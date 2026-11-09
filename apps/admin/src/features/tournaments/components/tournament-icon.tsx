"use client";

import { TrophyIcon } from "lucide-react";
import { GameIcon, iconShapeClass, type IconShape } from "@/features/games/components/game-icon";
import { useGame } from "@/features/games/hooks/use-game";
import { cn } from "@/lib/utils";
import type { Tournament } from "@/trpc/types";

// Tournaments without an uploaded logo borrow their game's icon
export function TournamentIcon({
  tournament,
  shape = "rounded",
  className,
}: {
  tournament: Pick<Tournament, "game"> & { logoUrl?: string | null };
  shape?: IconShape;
  className?: string;
}) {
  const game = useGame(tournament.game);

  if (tournament.logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={tournament.logoUrl}
        alt=""
        className={cn("size-6 shrink-0 object-contain", iconShapeClass[shape], className)}
      />
    );
  }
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
