"use client";

import Link from "next/link";
import { ChevronRightIcon, TrophyIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { tournamentPath } from "@/config/navigation";
import { trpc } from "@/trpc/client";

const RECENT_LIMIT = 5;

export function RecentTournamentsCard() {
  const tournaments = trpc.tournaments.list.useQuery();
  const recent = tournaments.data?.slice(0, RECENT_LIMIT);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent tournaments</CardTitle>
        <CardDescription>
          {tournaments.data ? `${tournaments.data.length} in total` : "Loading…"}
        </CardDescription>
        <CardAction>
          <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/tournaments" />}>
            View all
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {tournaments.error && <ErrorAlert error={tournaments.error} />}
        {tournaments.isPending && (
          <div className="space-y-2">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        )}
        {recent?.length === 0 && <p className="text-sm text-muted-foreground">No tournaments yet.</p>}
        <ul className="-mx-2">
          {recent?.map((tournament) => (
            <li key={tournament.id}>
              <Link
                href={tournamentPath(tournament.slug)}
                className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-muted"
              >
                <div className="flex size-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <TrophyIcon className="size-4" />
                </div>
                <div className="grid flex-1 leading-tight">
                  <span className="text-sm font-medium">{tournament.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">{tournament.slug}</span>
                </div>
                <ChevronRightIcon className="size-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
