import type { Metadata } from "next";
import { BrandingSettings } from "@/features/tournaments/components/settings/branding-settings";

export const metadata: Metadata = { title: "Branding · Tournament settings" };

export default function TournamentBrandingPage() {
  return <BrandingSettings />;
}
