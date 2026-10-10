import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { CreateTournamentDialog } from "@/features/tournaments/components/create-tournament-dialog";
import { TournamentsTable } from "@/features/tournaments/components/tournaments-table";

export const metadata: Metadata = { title: "Tournaments" };

export default function TournamentsPage() {
  return (
    <>
      <PageHeader
        title="Tournaments"
        description="Open a tournament to manage it."
        actions={<CreateTournamentDialog />}
      />
      <TournamentsTable />
    </>
  );
}
