import type { Metadata } from "next";
import { UsersIcon } from "lucide-react";
import { TournamentPagePlaceholder } from "@/features/tournaments/components/tournament-page-placeholder";

export const metadata: Metadata = { title: "Teams" };

export default function Page() {
  return <TournamentPagePlaceholder title="Teams" description="Teams taking part in this tournament" icon={UsersIcon} />;
}
