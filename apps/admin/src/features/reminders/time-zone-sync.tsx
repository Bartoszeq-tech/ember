"use client";

import { useEffect } from "react";
import { trpc } from "@/trpc/client";
import { browserTimeZone } from "./format";

// Due dates have no time zone, so reminders about them need to know where this person is: wherever they last
// opened the app
export function TimeZoneSync() {
  const utils = trpc.useUtils();
  const stored = trpc.reminders.settings.useQuery(undefined, { staleTime: Infinity }).data?.timeZone;
  const { mutate } = trpc.reminders.updateSettings.useMutation({ onSuccess: () => utils.reminders.settings.invalidate() });

  useEffect(() => {
    const timeZone = browserTimeZone();
    if (stored !== undefined && stored !== timeZone) mutate({ timeZone });
  }, [stored, mutate]);

  return null;
}
