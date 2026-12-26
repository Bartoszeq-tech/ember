"use client";

import { REMINDER_OFFSETS, type ReminderOffset } from "@ember/contracts";
import { BellIcon, BellOffIcon } from "lucide-react";
import { toast } from "sonner";
import { IconSelect, type IconSelectItem } from "@/components/shared/icon-select";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import { offsetLabel } from "./format";

const OFF = "off";

const icon = (Icon: typeof BellIcon) => (
  <span className="flex size-6 items-center justify-center rounded-md bg-muted text-muted-foreground">
    <Icon className="size-3.5" />
  </span>
);
const items: IconSelectItem<string>[] = [
  { value: OFF, label: "Off", icon: icon(BellOffIcon) },
  ...REMINDER_OFFSETS.map((before) => ({ value: String(before), label: offsetLabel(before), icon: icon(BellIcon) })),
];

// When to be reminded of cards assigned to you
export function DueReminderSelect() {
  const utils = trpc.useUtils();
  const settings = trpc.reminders.settings.useQuery();
  const update = trpc.reminders.updateSettings.useMutation({
    onSuccess: () => utils.reminders.settings.invalidate(),
    onError: (error) => toast.error(getErrorMessage(error, "Couldn't save the setting")),
  });
  // Shows the new choice while it's being saved
  const assigned = update.isPending ? update.variables.assigned : settings.data?.assigned;

  return (
    <IconSelect
      items={items}
      value={assigned === undefined ? null : assigned === null ? OFF : String(assigned)}
      onValueChange={(value) => update.mutate({ assigned: value === OFF ? null : (Number(value) as ReminderOffset) })}
      disabled={!settings.data}
      className="w-60"
    />
  );
}
