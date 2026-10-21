import type { Metadata } from "next";
import { ListOrderedIcon } from "lucide-react";
import { TournamentPagePlaceholder } from "@/features/tournaments/components/tournament-page-placeholder";

export const metadata: Metadata = { title: "Standings" };

export default function Page() {
  return <TournamentPagePlaceholder title="Standings" description="Rankings across all stages" icon={ListOrderedIcon} />;
}
