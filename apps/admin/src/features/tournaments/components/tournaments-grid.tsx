"use client";

import Link from "next/link";
import { CalendarIcon, Gamepad2Icon, type LucideIcon, TrophyIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { tournamentPath } from "@/config/navigation";
import { GameIcon } from "@/features/games/components/game-icon";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import type { GameModule } from "@/trpc/types";
import { getPlaceholderDetails } from "../placeholder";
import { CreateTournamentDialog } from "./create-tournament-dialog";

type BannerColors = { from: string; to: string };

// Banner gradients keyed by game id so every tournament of a game shares its look
const GAME_BANNERS: Record<string, BannerColors> = {
  valorant: { from: "oklch(0.62 0.23 25)", to: "oklch(0.75 0.18 55)" },
  cs2: { from: "var(--chart-3)", to: "var(--chart-3)" },
  "league-of-legends": { from: "var(--chart-2)", to: "var(--chart-2)" },
  "dota-2": { from: "var(--chart-1)", to: "var(--chart-1)" },
};

const FALLBACK_ACCENTS = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5"];

// Games without a set gradient still get a stable color derived from their id
function bannerFor(gameId: string): BannerColors {
  if (GAME_BANNERS[gameId]) {
    return GAME_BANNERS[gameId];
  }
  let hash = 0;
  for (const char of gameId) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  const color = `var(${FALLBACK_ACCENTS[Math.abs(hash) % FALLBACK_ACCENTS.length]})`;
  return { from: color, to: color };
}

// Fixed locale and zone so server and client render the same string
const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const currencyFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// Game-tinted banner with the game logo blown up as a watermark
function Banner({ gameId, game }: { gameId: string; game?: GameModule }) {
  const { from, to } = bannerFor(gameId);

  return (
    <div
      style={{ "--banner-from": from, "--banner-to": to } as React.CSSProperties}
      className="absolute inset-0 overflow-hidden bg-linear-to-br from-(color:--banner-from)/70 to-(color:--banner-to)/20"
    >
      {game && (
        <GameIcon
          game={game}
          shape="square"
          className="absolute -top-6 -right-6 size-40 rotate-12 opacity-25 grayscale clip-notch-lg"
        />
      )}
    </div>
  );
}

function Meta({ icon: Icon, children, muted }: { icon: LucideIcon; children: React.ReactNode; muted?: boolean }) {
  return (
    <span className={cn("flex items-center gap-1.5 text-xs", muted ? "text-muted-foreground" : "font-medium")}>
      <Icon className="size-3.5 text-muted-foreground" />
      {children}
    </span>
  );
}

function TournamentCard({ tournament, game }: { tournament: { id: string; name: string; game: string }; game?: GameModule }) {
  const details = getPlaceholderDetails(tournament.id);
  const subtitle = [game?.name ?? tournament.game, details.format, details.region].join(" · ");

  return (
    <Link
      href={tournamentPath(tournament.id)}
      className="group flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground transition-colors outline-none hover:border-foreground/20 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="relative h-28 border-b bg-muted">
        <Banner gameId={tournament.game} game={game} />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-[linear-gradient(to_top,rgb(0_0_0/0.28),rgb(0_0_0/0.16)_30%,rgb(0_0_0/0.06)_65%,transparent)]" />
        {/* Card-colored frame cut out of the banner around the game logo. The inner notch is
            smaller by p * (2 - √2) (0.5rem - 0.25rem * 0.586) so the diagonal gap matches the 0.25rem edges. */}
        <div className="absolute -bottom-7 left-5 bg-card p-1 clip-notch">
          <div className="flex size-12 items-center justify-center bg-muted clip-notch [--notch:0.3536rem]">
            {game ? (
              <GameIcon game={game} shape="square" className="size-full" />
            ) : (
              <Gamepad2Icon className="size-5 text-muted-foreground" />
            )}
          </div>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-4 px-5 pt-10 pb-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate font-heading text-base font-semibold">{tournament.name}</span>
          <span className="truncate text-xs text-muted-foreground">{subtitle}</span>
        </div>
      </div>
      <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1 border-t bg-muted/30 px-5 py-2.5">
        {details.startsAt ? (
          <Meta icon={CalendarIcon}>
            Starts {dateFormat.format(details.startsAt)}
          </Meta>
        ) : (
          <Meta icon={CalendarIcon} muted>
            Date TBA
          </Meta>
        )}
        {details.prizePool ? <Meta icon={TrophyIcon}>{currencyFormat.format(details.prizePool)}</Meta> : null}
      </div>
    </Link>
  );
}

function TournamentCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border bg-card">
      <Skeleton className="h-28 rounded-none" />
      <div className="flex flex-col gap-4 px-5 pt-10 pb-4">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <div className="flex min-h-11 items-center gap-4 border-t px-5 py-2.5">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-16" />
      </div>
    </div>
  );
}

function TournamentsEmpty() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <TrophyIcon />
        </EmptyMedia>
        <EmptyTitle>No tournaments yet</EmptyTitle>
        <EmptyDescription>Create your first tournament to start configuring it.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <CreateTournamentDialog />
      </EmptyContent>
    </Empty>
  );
}

export function TournamentsGrid() {
  const tournaments = trpc.tournaments.list.useQuery();
  const games = trpc.games.list.useQuery();
  const gamesById = new Map(games.data?.map((game) => [game.id, game]));

  if (tournaments.error) {
    return <ErrorAlert error={tournaments.error} />;
  }

  if (tournaments.data?.length === 0) {
    return <TournamentsEmpty />;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {tournaments.isPending
        ? Array.from({ length: 3 }, (_, index) => <TournamentCardSkeleton key={index} />)
        : tournaments.data.map((tournament) => (
            <TournamentCard key={tournament.id} tournament={tournament} game={gamesById.get(tournament.game)} />
          ))}
    </div>
  );
}
