import { Gamepad2Icon } from "lucide-react";
import { GameIcon } from "@/features/games/components/game-icon";
import { cn } from "@/lib/utils";
import type { GameModule, Tournament } from "@/trpc/types";

type BannerTournament = Pick<Tournament, "game" | "color" | "bannerUrl">;
type BannerColors = { from: string; to: string };

const FALLBACK_ACCENTS = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5"];

// Tournament color first, then the game's colors, then a stable theme color derived from the game id
export function bannerColors(tournament: Pick<BannerTournament, "game" | "color">, game?: GameModule): BannerColors {
  if (tournament.color) {
    return { from: tournament.color, to: tournament.color };
  }
  if (game?.banner) {
    return game.banner;
  }
  let hash = 0;
  for (const char of tournament.game) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  const color = `var(${FALLBACK_ACCENTS[Math.abs(hash) % FALLBACK_ACCENTS.length]})`;
  return { from: color, to: color };
}

// Fills its positioned parent. Transparent uploads sit on the tournament color when one is set.
export function TournamentBanner({
  tournament,
  game,
  className,
}: {
  tournament: BannerTournament;
  game?: GameModule;
  className?: string;
}) {
  const { from, to } = bannerColors(tournament, game);
  const solid = tournament.bannerUrl && tournament.color;

  return (
    <div
      style={{ "--banner-from": from, "--banner-to": to } as React.CSSProperties}
      className={cn(
        "absolute inset-0 overflow-hidden",
        solid ? "bg-(--banner-from)" : "bg-linear-to-br from-(color:--banner-from)/70 to-(color:--banner-to)/20",
        className,
      )}
    >
      {tournament.bannerUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={tournament.bannerUrl} alt="" className="size-full object-cover" />
      ) : (
        game && (
          <GameIcon
            game={game}
            shape="square"
            className="absolute -top-6 -right-6 size-40 rotate-12 opacity-25 grayscale clip-notch-lg"
          />
        )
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
