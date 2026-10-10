"use client";

import Link from "next/link";
import { ChevronRightIcon, TrophyIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { tournamentPath } from "@/config/navigation";
import { trpc } from "@/trpc/client";
import { CreateTournamentDialog } from "./create-tournament-dialog";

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

export function TournamentsTable() {
  const tournaments = trpc.tournaments.list.useQuery();

  if (tournaments.error) {
    return <ErrorAlert error={tournaments.error} />;
  }

  if (tournaments.data?.length === 0) {
    return <TournamentsEmpty />;
  }

  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-5">Name</TableHead>
            <TableHead>Slug</TableHead>
            <TableHead className="w-0 pr-5">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tournaments.isPending
            ? Array.from({ length: 3 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell className="pl-5">
                    <Skeleton className="h-4 w-40" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-24" />
                  </TableCell>
                  <TableCell className="pr-5" />
                </TableRow>
              ))
            : tournaments.data.map((tournament) => (
                <TableRow key={tournament.id}>
                  <TableCell className="pl-5 font-medium">
                    <Link href={tournamentPath(tournament.slug)} className="hover:underline">
                      {tournament.name}
                    </Link>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{tournament.slug}</TableCell>
                  <TableCell className="pr-5 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      nativeButton={false}
                      render={<Link href={tournamentPath(tournament.slug)} />}
                    >
                      Open
                      <ChevronRightIcon data-icon="inline-end" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </Card>
  );
}
