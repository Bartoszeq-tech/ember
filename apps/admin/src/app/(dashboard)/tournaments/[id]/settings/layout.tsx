import { TournamentSettingsLayout } from "@/features/tournaments/components/settings/settings-layout";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return <TournamentSettingsLayout>{children}</TournamentSettingsLayout>;
}
