"use client";

import { toast } from "sonner";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { RouterOutputs } from "@/trpc/types";

export type Access = RouterOutputs["instance"]["access"];
export type AccessProvider = Access["providers"][number];

function useRefreshAccess() {
  const utils = trpc.useUtils();
  // Awaited by the mutations, so controls stay busy until they show the saved value
  return () => Promise.all([utils.instance.invalidate(), utils.activity.invalidate()]);
}

export function useUpdateAccess() {
  const refresh = useRefreshAccess();
  return trpc.instance.updateAccess.useMutation({
    onSuccess: async () => {
      await refresh();
      toast.success("Access settings saved");
    },
    onError: (error) => toast.error("Couldn't save", { description: getErrorMessage(error) }),
  });
}

export function useSaveProvider() {
  const refresh = useRefreshAccess();
  return trpc.instance.saveOAuthProvider.useMutation({ onSuccess: refresh });
}

export function useRemoveProvider() {
  const refresh = useRefreshAccess();
  return trpc.instance.removeOAuthProvider.useMutation({ onSuccess: refresh });
}
