import type { Metadata } from "next";
import { GitForkIcon } from "lucide-react";
import { TournamentPagePlaceholder } from "@/features/tournaments/components/tournament-page-placeholder";

export const metadata: Metadata = { title: "Group stage" };

export default function Page() {
  return <TournamentPagePlaceholder title="Group stage" description="Groups and round-robin pairings" icon={GitForkIcon} />;
}
