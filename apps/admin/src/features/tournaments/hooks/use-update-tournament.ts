"use client";

import { trpc } from "@/trpc/client";

export function useUpdateTournament() {
  const utils = trpc.useUtils();

  return trpc.tournaments.update.useMutation({
    onSuccess: async (updated) => {
      utils.tournaments.byId.setData({ id: updated.id }, updated);
      await Promise.all([utils.tournaments.list.invalidate(), utils.tournaments.search.invalidate()]);
    },
  });
}
