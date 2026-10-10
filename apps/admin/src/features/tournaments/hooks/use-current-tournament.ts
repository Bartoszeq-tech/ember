"use client";

import { useParams } from "next/navigation";
import { trpc } from "@/trpc/client";

// The tournament named by the `[slug]` route segment, if the user is inside one
export function useCurrentTournament() {
  const { slug } = useParams<{ slug?: string }>();

  const tournament = trpc.tournaments.bySlug.useQuery(
    { slug: slug ?? "" },
    { enabled: Boolean(slug) },
  );

  return { slug, tournament };
}
