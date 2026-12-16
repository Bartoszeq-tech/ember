"use client";

import { trpc } from "@/trpc/client";

export function usePermissions() {
  const query = trpc.me.permissions.useQuery();

  function can(permission: string) {
    return query.data?.includes(permission) ?? false;
  }

  return { can, isLoading: query.isLoading, error: query.error };
}

export function usePermission(permission: string) {
  const { can, isLoading } = usePermissions();
  return { allowed: can(permission), isLoading };
}
