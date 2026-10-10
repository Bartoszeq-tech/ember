import { TournamentBoundary } from "@/features/tournaments/components/tournament-boundary";

export default function TournamentLayout({ children }: { children: React.ReactNode }) {
  return <TournamentBoundary>{children}</TournamentBoundary>;
}
