import type { Metadata } from "next";
import { TrophyIcon } from "lucide-react";
import { TournamentPagePlaceholder } from "@/features/tournaments/components/tournament-page-placeholder";

export const metadata: Metadata = { title: "Results" };

export default function Page() {
  return <TournamentPagePlaceholder title="Results" description="Reported scores for completed matches" icon={TrophyIcon} />;
}
