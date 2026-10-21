import type { Metadata } from "next";
import { SlidersHorizontalIcon } from "lucide-react";
import { TournamentPagePlaceholder } from "@/features/tournaments/components/tournament-page-placeholder";

export const metadata: Metadata = { title: "Format & rules" };

export default function Page() {
  return <TournamentPagePlaceholder title="Format & rules" description="Stages, match format and tiebreakers" icon={SlidersHorizontalIcon} />;
}
