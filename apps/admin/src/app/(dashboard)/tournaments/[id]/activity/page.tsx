import type { Metadata } from "next";
import { TournamentActivity } from "@/features/activity/components/tournament-activity";

export const metadata: Metadata = { title: "Activity log" };

export default function TournamentActivityPage() {
  return <TournamentActivity />;
}
