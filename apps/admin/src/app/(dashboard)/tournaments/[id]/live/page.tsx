import type { Metadata } from "next";
import { RadioIcon } from "lucide-react";
import { TournamentPagePlaceholder } from "@/features/tournaments/components/tournament-page-placeholder";

export const metadata: Metadata = { title: "Live control" };

export default function Page() {
  return <TournamentPagePlaceholder title="Live control" description="Run ongoing matches, pause rounds and push score updates" icon={RadioIcon} />;
}
