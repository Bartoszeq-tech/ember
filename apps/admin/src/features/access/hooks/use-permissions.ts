"use client";

import { trpc } from "@/trpc/client";

export function usePermissions() {
  const query = trpc.me.permissions.useQuery();

  function can(permission: string, tournamentId?: string) {
    if (!query.data) {
      return false;
    }
    const granted = (tournamentId && query.data.tournaments[tournamentId]) || query.data.instance;
    return granted.includes(permission);
  }

  return { can, isLoading: query.isLoading, error: query.error };
}

export function usePermission(permission: string, tournamentId?: string) {
  const { can, isLoading } = usePermissions();
  return { allowed: can(permission, tournamentId), isLoading };
}
