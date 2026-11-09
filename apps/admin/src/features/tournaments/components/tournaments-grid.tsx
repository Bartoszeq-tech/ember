"use client";

import Link from "next/link";
import { CalendarIcon, type LucideIcon, TrophyIcon } from "lucide-react";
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
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import type { GameModule, Tournament } from "@/trpc/types";
import { getPlaceholderDetails } from "../placeholder";
import { CreateTournamentDialog } from "./create-tournament-dialog";
import { BannerShade, TournamentBanner, TournamentEmblem } from "./tournament-banner";

// Fixed locale and zone so server and client render the same string
const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const currencyFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function Meta({ icon: Icon, children, muted }: { icon: LucideIcon; children: React.ReactNode; muted?: boolean }) {
  return (
    <span className={cn("flex items-center gap-1.5 text-xs", muted ? "text-muted-foreground" : "font-medium")}>
      <Icon className="size-3.5 text-muted-foreground" />
      {children}
    </span>
  );
}

function TournamentCard({ tournament, game }: { tournament: Tournament; game?: GameModule }) {
  const details = getPlaceholderDetails(tournament.id);
  const subtitle = [game?.name ?? tournament.game, details.format, details.region].join(" · ");

  return (
    <Link
      href={tournamentPath(tournament.id)}
      className="group flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground transition-colors outline-none hover:border-foreground/20 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="relative h-28 border-b bg-muted">
        <TournamentBanner tournament={tournament} game={game} />
        <BannerShade className="h-10 opacity-50" />
        <TournamentEmblem tournament={tournament} game={game} className="absolute -bottom-7 left-5" />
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
