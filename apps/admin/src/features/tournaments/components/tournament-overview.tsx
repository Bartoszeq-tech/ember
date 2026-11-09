"use client";

import Link from "next/link";
import { ChevronRightIcon, PaletteIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getTournamentNavigation, tournamentPath, tournamentSettingsPath } from "@/config/navigation";
import { GameIcon } from "@/features/games/components/game-icon";
import { useGame } from "@/features/games/hooks/use-game";
import { usePermission } from "@/features/access/hooks/use-permissions";
import { BannerShade, TournamentBanner, TournamentEmblem } from "./tournament-banner";
import { useTournament } from "./tournament-boundary";

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm sm:col-span-2">{children}</dd>
    </div>
  );
}

function TournamentHero() {
  const tournament = useTournament();
  const game = useGame(tournament.game);
  const { allowed } = usePermission("tournaments.update", tournament.id);

  return (
    <div>
      <div className="relative h-32 overflow-hidden rounded-xl border bg-muted sm:h-48">
        <TournamentBanner tournament={tournament} game={game} />
        <BannerShade className="h-24" />
      </div>
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3 pl-4 sm:pl-6">
        <TournamentEmblem
          tournament={tournament}
          game={game}
          size="lg"
          className="relative -mt-10 bg-background sm:-mt-12"
        />
        <div className="min-w-0 flex-1 pt-3 sm:pt-4">
          <h1 className="truncate font-heading text-xl font-semibold tracking-wide uppercase sm:text-2xl">
            {tournament.name}
          </h1>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            {game && <GameIcon game={game} className="size-4" />}
            {game?.name ?? tournament.game}
          </p>
        </div>
        {allowed && (
          <Button
            variant="outline"
            size="sm"
            className="mt-3 sm:mt-4"
            nativeButton={false}
            render={<Link href={tournamentSettingsPath(tournament.id, "branding")} />}
          >
            <PaletteIcon />
            Edit branding
          </Button>
        )}
      </div>
    </div>
  );
}

export function TournamentOverview() {
  const tournament = useTournament();
  const game = useGame(tournament.game);
  // Every tournament page except this one, as quick links
  const sections = getTournamentNavigation(tournament.id, tournament.game)
    .flatMap((section) => section.items)
    .filter((item) => item.href !== tournamentPath(tournament.id));

  return (
    <>
      <TournamentHero />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Details</CardTitle>
            <CardDescription>Basic information about this tournament</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="divide-y">
              <DetailRow label="Name">{tournament.name}</DetailRow>
              <DetailRow label="Game">
                <span className="flex items-center gap-2">
                  {game && <GameIcon game={game} className="size-5" />}
                  {game?.name ?? tournament.game}
                </span>
              </DetailRow>
              <DetailRow label="ID">
                <code className="font-mono text-xs text-muted-foreground">{tournament.id}</code>
              </DetailRow>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Manage</CardTitle>
            <CardDescription>Configure this tournament</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            {sections.map((section) => (
              <Button
                key={section.href}
                variant="ghost"
                className="justify-start"
                nativeButton={false}
                render={<Link href={section.href} />}
              >
                <section.icon />
                {section.title}
                <ChevronRightIcon className="ml-auto" />
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
