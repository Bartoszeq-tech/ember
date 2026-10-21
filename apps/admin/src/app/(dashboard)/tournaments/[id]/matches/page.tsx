import type { Metadata } from "next";
import { CalendarClockIcon } from "lucide-react";
import { TournamentPagePlaceholder } from "@/features/tournaments/components/tournament-page-placeholder";

export const metadata: Metadata = { title: "Schedule" };

export default function Page() {
  return <TournamentPagePlaceholder title="Schedule" description="Upcoming matches and their start times" icon={CalendarClockIcon} />;
}
