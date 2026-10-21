import type { Metadata } from "next";
import { TournamentSettings } from "@/features/tournaments/components/tournament-settings";

export const metadata: Metadata = { title: "Tournament settings" };

export default function TournamentSettingsPage() {
  return <TournamentSettings />;
}
