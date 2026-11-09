import { Gamepad2Icon } from "lucide-react";
import { GameIcon } from "@/features/games/components/game-icon";
import { cn } from "@/lib/utils";
import type { GameModule, Tournament } from "@/trpc/types";

type BannerTournament = Pick<Tournament, "game" | "bannerUrl">;
type BannerColors = { from: string; to: string };

const FALLBACK_ACCENTS = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5"];

// The game's colors, or a stable theme color derived from the game id for games without any
function bannerColors(gameId: string, game?: GameModule): BannerColors {
  if (game?.banner) {
    return game.banner;
  }
  let hash = 0;
  for (const char of gameId) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  const color = `var(${FALLBACK_ACCENTS[Math.abs(hash) % FALLBACK_ACCENTS.length]})`;
  return { from: color, to: color };
}

const markStyle = (url: string): React.CSSProperties => {
  const mask = `url(${url}) center / contain no-repeat`;
  return { mask, WebkitMask: mask };
};

// Fills its positioned parent; transparent uploads show the game gradient behind them
export function TournamentBanner({
  tournament,
  game,
  className,
}: {
  tournament: BannerTournament;
  game?: GameModule;
  className?: string;
}) {
  const { from, to } = bannerColors(tournament.game, game);

  return (
    <div
      style={{ "--banner-from": from, "--banner-to": to } as React.CSSProperties}
      className={cn(
        "absolute inset-0 overflow-hidden",
        "bg-linear-to-br from-(color:--banner-from)/70 to-(color:--banner-to)/20",
        className,
      )}
    >
      {tournament.bannerUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={tournament.bannerUrl} alt="" className="size-full object-cover" />
      ) : (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,rgb(255_255_255/0.22),transparent_60%)]" />
          {game?.mark && (
            <div
              style={markStyle(game.mark)}
              className="absolute top-1/2 right-[6%] aspect-square h-[65%] -translate-y-1/2 -rotate-12 bg-white/15"
            />
          )}
        </>
      )}
    </div>
  );
}

export function BannerShade({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "absolute inset-x-0 bottom-0 h-16 bg-[linear-gradient(to_top,rgb(0_0_0/0.28),rgb(0_0_0/0.16)_30%,rgb(0_0_0/0.06)_65%,transparent)]",
        className,
      )}
    />
  );
}

// Inner notches are smaller by p * (2 - √2) so the diagonal gap matches the straight edges of the frame
const emblemSizes = {
  md: { frame: "p-1 [--notch:0.5rem]", inner: "size-12 [--notch:0.3536rem]", fallback: "size-5" },
  lg: { frame: "p-1 [--notch:0.75rem]", inner: "size-20 sm:size-24 [--notch:0.6036rem]", fallback: "size-8" },
};

// Logo in a notched frame cut out of the banner; className sets the frame color to match what's behind it
export function TournamentEmblem({
  tournament,
  game,
  size = "md",
  className,
}: {
  tournament: Pick<Tournament, "logoUrl">;
  game?: GameModule;
  size?: keyof typeof emblemSizes;
  className?: string;
}) {
  const sizes = emblemSizes[size];

  return (
    <div className={cn("shrink-0 bg-card clip-notch", sizes.frame, className)}>
      <div className={cn("flex items-center justify-center bg-muted clip-notch", sizes.inner)}>
        {tournament.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={tournament.logoUrl} alt="" className="size-full object-contain" />
        ) : game ? (
          <GameIcon game={game} shape="square" className="size-full" />
        ) : (
          <Gamepad2Icon className={cn("text-muted-foreground", sizes.fallback)} />
        )}
      </div>
    </div>
  );
}
