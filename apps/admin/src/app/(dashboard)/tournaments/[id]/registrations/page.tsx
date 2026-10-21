import type { Metadata } from "next";
import { UserPlusIcon } from "lucide-react";
import { TournamentPagePlaceholder } from "@/features/tournaments/components/tournament-page-placeholder";

export const metadata: Metadata = { title: "Registrations" };

export default function Page() {
  return <TournamentPagePlaceholder title="Registrations" description="Applications waiting for approval" icon={UserPlusIcon} />;
}
