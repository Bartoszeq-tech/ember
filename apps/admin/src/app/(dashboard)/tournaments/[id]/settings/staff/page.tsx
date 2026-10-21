import type { Metadata } from "next";
import { ShieldCheckIcon } from "lucide-react";
import { TournamentPagePlaceholder } from "@/features/tournaments/components/tournament-page-placeholder";

export const metadata: Metadata = { title: "Staff" };

export default function Page() {
  return <TournamentPagePlaceholder title="Staff" description="Admins and referees for this tournament" icon={ShieldCheckIcon} />;
}
