import type { Metadata } from "next";
import { MegaphoneIcon } from "lucide-react";
import { TournamentPagePlaceholder } from "@/features/tournaments/components/tournament-page-placeholder";

export const metadata: Metadata = { title: "Announcements" };

export default function Page() {
  return <TournamentPagePlaceholder title="Announcements" description="Messages sent to teams and shown on the public page" icon={MegaphoneIcon} />;
}
