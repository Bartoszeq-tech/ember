"use client";

import { trpc } from "@/trpc/client";

// Whether the signed-in user holds a permission, optionally within a tournament.
// UI gating only: the API enforces every permission on its own.
export function usePermission(permission: string, tournamentId?: string) {
  const query = trpc.me.can.useQuery({ permission, tournamentId });

  return {
    allowed: query.data === true,
    isLoading: query.isLoading,
  };
}
