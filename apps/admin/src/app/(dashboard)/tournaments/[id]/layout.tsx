import { notFound } from "next/navigation";
import { objectIdPattern } from "@anymatch/contracts";
import { TournamentBoundary } from "@/features/tournaments/components/tournament-boundary";

export default async function TournamentLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  // Malformed ids 404 here instead of failing the API's input validation
  if (!objectIdPattern.test(id)) {
    notFound();
  }
  return <TournamentBoundary>{children}</TournamentBoundary>;
}
