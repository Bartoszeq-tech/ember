import { notFound } from "next/navigation";
import { TournamentBoundary } from "@/features/tournaments/components/tournament-boundary";

// Matches the API's objectId validator, so malformed ids 404 instead of failing input validation
const objectIdPattern = /^[a-f\d]{24}$/i;

export default async function TournamentLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!objectIdPattern.test(id)) {
    notFound();
  }
  return <TournamentBoundary>{children}</TournamentBoundary>;
}
