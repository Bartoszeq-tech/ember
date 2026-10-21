import type { Metadata } from "next";
import { FlagIcon } from "lucide-react";
import { TournamentPagePlaceholder } from "@/features/tournaments/components/tournament-page-placeholder";

export const metadata: Metadata = { title: "Disputes" };

export default function Page() {
  return <TournamentPagePlaceholder title="Disputes" description="Score reports contested by a team" icon={FlagIcon} />;
}
