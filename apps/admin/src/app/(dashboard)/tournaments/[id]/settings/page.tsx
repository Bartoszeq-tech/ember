import type { Metadata } from "next";
import { GeneralSettings } from "@/features/tournaments/components/settings/general-settings";

export const metadata: Metadata = { title: "Tournament settings" };

export default function TournamentSettingsPage() {
  return <GeneralSettings />;
}
