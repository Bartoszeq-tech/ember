"use client";

import { useParams, usePathname } from "next/navigation";
import { trpc } from "@/trpc/client";

// The tournament named by the `[id]` route segment, if the user is inside one
export function useCurrentTournament() {
  const { id } = useParams<{ id?: string }>();
  const pathname = usePathname();
  // `[id]` is also the role and user segment, so only treat it as a tournament under /tournaments
  const tournamentId = pathname.startsWith("/tournaments/") ? id : undefined;

  const tournament = trpc.tournaments.byId.useQuery(
    { id: tournamentId ?? "" },
    { enabled: tournamentId !== undefined, retry: false },
  );

  return { id: tournamentId, tournament };
}
