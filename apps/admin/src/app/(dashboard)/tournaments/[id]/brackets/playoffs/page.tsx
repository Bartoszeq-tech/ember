import type { Metadata } from "next";
import { GitForkIcon } from "lucide-react";
import { TournamentPagePlaceholder } from "@/features/tournaments/components/tournament-page-placeholder";

export const metadata: Metadata = { title: "Playoffs" };

export default function Page() {
  return <TournamentPagePlaceholder title="Playoffs" description="Elimination bracket from the group stage onward" icon={GitForkIcon} />;
}
