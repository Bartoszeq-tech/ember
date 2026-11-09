import type { Metadata } from "next";
import { AdvancedSettings } from "@/features/tournaments/components/settings/advanced-settings";

export const metadata: Metadata = { title: "Advanced · Tournament settings" };

export default function TournamentAdvancedPage() {
  return <AdvancedSettings />;
}
