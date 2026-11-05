"use client";

import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getTournamentNavigation, tournamentPath } from "@/config/navigation";
import { GameIcon } from "@/features/games/components/game-icon";
import { useGame } from "@/features/games/hooks/use-game";
import { useTournament } from "./tournament-boundary";

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm sm:col-span-2">{children}</dd>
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
      <PageHeader title={tournament.name} description="Overview and quick links." />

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
