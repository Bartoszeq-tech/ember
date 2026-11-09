"use client";

import { LockIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { SubNav } from "@/components/layout/sub-nav";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { getTournamentSettingsNavigation } from "@/config/navigation";
import { usePermission } from "@/features/access/hooks/use-permissions";
import { useTournament } from "../tournament-boundary";

export function TournamentSettingsLayout({ children }: { children: React.ReactNode }) {
  const tournament = useTournament();
  const { allowed, isLoading } = usePermission("tournaments.update", tournament.id);

  return (
    <>
      <PageHeader title="Settings" description="Manage how this tournament is set up." />
      <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <SubNav label="Tournament settings" items={getTournamentSettingsNavigation(tournament.id)} />
        </aside>
        <div className="grid max-w-3xl min-w-0 content-start gap-6 [&_[data-slot=card-description]]:text-xs">
          {!allowed && !isLoading && (
            <Alert>
              <LockIcon />
              <AlertTitle>View only</AlertTitle>
              <AlertDescription>You don&apos;t have permission to change this tournament&apos;s settings.</AlertDescription>
            </Alert>
          )}
          {children}
        </div>
      </div>
    </>
  );
}
