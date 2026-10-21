import type { Metadata } from "next";
import { ClipboardCheckIcon } from "lucide-react";
import { TournamentPagePlaceholder } from "@/features/tournaments/components/tournament-page-placeholder";

export const metadata: Metadata = { title: "Check-in" };

export default function Page() {
  return <TournamentPagePlaceholder title="Check-in" description="Confirm teams are present before matches begin" icon={ClipboardCheckIcon} />;
}
