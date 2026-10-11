import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { CreateTournamentDialog } from "@/features/tournaments/components/create-tournament-dialog";
import { TournamentsGrid } from "@/features/tournaments/components/tournaments-grid";

export const metadata: Metadata = { title: "Tournaments" };

export default function TournamentsPage() {
  return (
    <>
      <PageHeader
        title="Tournaments"
        description="Open a tournament to manage it."
        actions={<CreateTournamentDialog />}
      />
      <TournamentsGrid />
    </>
  );
}
