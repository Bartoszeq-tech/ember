"use client";

import { trpc } from "@/trpc/client";

export function useGame(gameId: string | undefined) {
  const games = trpc.games.list.useQuery();
  return games.data?.find((game) => game.id === gameId);
}
