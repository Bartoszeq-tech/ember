import type { Metadata } from "next";
import { TournamentOverview } from "@/features/tournaments/components/tournament-overview";

export const metadata: Metadata = { title: "Tournament" };

export default function TournamentPage() {
  return <TournamentOverview />;
}
