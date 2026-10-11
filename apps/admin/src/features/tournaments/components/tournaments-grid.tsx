"use client";

import Image from "next/image";
import Link from "next/link";
import { TrophyIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Badge } from "@/components/ui/badge";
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
import { getPlaceholderDetails, type TournamentStatus } from "../placeholder";
import { CreateTournamentDialog } from "./create-tournament-dialog";

const ACCENTS = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5"];

// Stable per-tournament accent so a card keeps its color between visits
function accentFor(slug: string) {
  let hash = 0;
  for (const char of slug) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  return `var(${ACCENTS[Math.abs(hash) % ACCENTS.length]})`;
}

function monogram(name: string) {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2);
  return letters.toUpperCase();
}

const STATUS_LABELS: Record<TournamentStatus, { label: string; dot: string }> = {
  not_started: { label: "Not started", dot: "bg-zinc-400" },
  registration: { label: "Registration open", dot: "bg-sky-400" },
  running: { label: "Running", dot: "bg-emerald-400" },
  completed: { label: "Completed", dot: "bg-violet-400" },
  cancelled: { label: "Cancelled", dot: "bg-red-400" },
};

// Fixed locale and zone so server and client render the same string
const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const currencyFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function StatusBadge({ status }: { status: TournamentStatus }) {
  const { label, dot } = STATUS_LABELS[status];

  return (
    <Badge className="h-6 gap-1.5 border-white/15 bg-black/60 px-2 text-white backdrop-blur-sm">
      <span className={cn("size-1.5 rounded-full", dot)} />
      {label}
    </Badge>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 px-4 py-3 first:pl-5 last:pr-5">
      <span className="text-[0.6875rem] font-semibold tracking-wider text-muted-foreground uppercase">{label}</span>
      <span className="truncate text-sm font-medium tabular-nums">{value}</span>
    </div>
  );
}

function TournamentCard({ tournament }: { tournament: { name: string; slug: string } }) {
  const details = getPlaceholderDetails(tournament.slug);

  return (
    <Link
      href={tournamentPath(tournament.slug)}
      style={{ "--accent-color": accentFor(tournament.slug) } as React.CSSProperties}
      className="flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground transition-colors outline-none hover:border-(color:--accent-color)/60 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="relative h-32 border-b bg-muted">
        <Image
          src={details.bannerUrl}
          alt=""
          fill
          sizes="(min-width: 1536px) 25vw, (min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/10 to-transparent" />
        <div className="absolute top-3 right-3">
          <StatusBadge status={details.status} />
        </div>
        <span className="absolute right-3 bottom-2.5 text-xs font-medium text-white/80">
          {details.game} · {details.map}
        </span>
        {/* Card-colored frame cut out of the banner around the monogram. The inner notch is
            smaller by p * (2 - √2) (0.5rem - 0.25rem * 0.586) so the diagonal gap matches the 0.25rem edges. */}
        <div className="absolute -bottom-7 left-5 bg-card p-1 clip-notch">
          <div className="flex size-12 items-center justify-center bg-(color:--accent-color) font-heading text-base font-bold tracking-wide text-white clip-notch [--notch:0.3536rem]">
            {monogram(tournament.name)}
          </div>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1 px-5 pt-10 pb-4">
        <span className="truncate font-heading text-base font-semibold">{tournament.name}</span>
        <span className="truncate text-xs text-muted-foreground">
          {details.format} · {details.region}
        </span>
      </div>
      <div className="grid grid-cols-3 divide-x border-t bg-muted/30">
        <Stat label="Teams" value={`${details.teams}/${details.maxTeams}`} />
        <Stat label="Starts" value={dateFormat.format(details.startsAt)} />
        <Stat label="Prize" value={details.prizePool ? currencyFormat.format(details.prizePool) : "—"} />
      </div>
    </Link>
  );
}

function TournamentCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border bg-card">
      <Skeleton className="h-32 rounded-none" />
      <div className="flex flex-col gap-2 px-5 pt-10 pb-4">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
      <div className="grid grid-cols-3 gap-4 border-t px-5 py-3">
        <Skeleton className="h-8" />
        <Skeleton className="h-8" />
        <Skeleton className="h-8" />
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
            <TournamentCard key={tournament.id} tournament={tournament} />
          ))}
    </div>
  );
}
