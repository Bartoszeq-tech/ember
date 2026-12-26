"use client";

import { useState } from "react";
import Link from "next/link";
import { DAY_REMINDER_TIME, dueReminderAt, MAX_REMINDERS_PER_CARD, REMINDER_OFFSETS, type AddReminderInput, type CardFeatures } from "@ember/contracts";
import { BellIcon, BellRingIcon, CheckIcon, PlusIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { accountPath } from "@/config/navigation";
import { DatePicker } from "@/features/boards/card-features/date-picker";
import { formatDue, fromDay, localDay, type DateValue } from "@/features/boards/card-features/dates";
import { useMinute } from "@/features/boards/card-features/due-date";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import { browserTimeZone, formatMoment, offsetLabel } from "./format";

const HOUR_MS = 60 * 60 * 1000;

function toMoment({ date, time = DAY_REMINDER_TIME }: DateValue) {
  const [hours, minutes] = time.split(":").map(Number);
  const at = fromDay(date);
  at.setHours(hours!, minutes!);
  return at;
}

function quickMoments() {
  const toMonday = ((8 - new Date().getDay()) % 7) || 7;
  return [
    { label: "In 1 hour", at: () => new Date(Date.now() + HOUR_MS) },
    { label: "Tomorrow morning", at: () => toMoment({ date: localDay(1) }) },
    { label: "Next Monday", at: () => toMoment({ date: localDay(toMonday) }) },
  ];
}

const headingClass = "text-xs font-semibold tracking-wide text-muted-foreground uppercase";

type CardRemindersProps = {
  card: { id: string; done: boolean; features: CardFeatures };
};

/**
 * The signed-in person's own reminders on a card: some time before it's due, or at any moment. Observers can use it
 * too, as nobody else sees or gets these.
 */
export function CardReminders({ card }: CardRemindersProps) {
  // Moments pass while the card is open
  useMinute();
  const utils = trpc.useUtils();
  const me = authClient.useSession().data?.user.id;
  const reminders = trpc.reminders.list.useQuery({ cardId: card.id }).data ?? [];
  const settings = trpc.reminders.settings.useQuery().data;

  const refresh = () => utils.reminders.list.invalidate({ cardId: card.id });
  const onError = (error: unknown) => toast.error(getErrorMessage(error, "Couldn't change the reminder"));
  const add = trpc.reminders.add.useMutation({ onSuccess: refresh, onError });
  const remove = trpc.reminders.remove.useMutation({ onSuccess: refresh, onError });
  const busy = add.isPending || remove.isPending;
  const full = reminders.length >= MAX_REMINDERS_PER_CARD;

  // A date being picked, until it's added
  const [draft, setDraft] = useState<DateValue | null>(null);
  const [picking, setPicking] = useState(false);

  const { dueDate, assignees = [] } = card.features;
  const now = new Date();
  const automatic = me && assignees.includes(me) ? (settings?.assigned ?? null) : null;
  const momentOf = (before: number) => (dueDate ? dueReminderAt(dueDate, before, browserTimeZone()) : null);

  const custom = reminders.flatMap(({ id, at }) => (at && new Date(at) > now ? [{ id, at: new Date(at) }] : []));
  const relative = new Map(reminders.flatMap(({ id, before }) => (before === null ? [] : [[before, id] as const])));
  // Without a time on the due date, "15 minutes before" means nothing; one set earlier stays listed so it can go
  const offsets = REMINDER_OFFSETS.filter((before) => dueDate?.time || before === 0 || before >= 24 * 60 || relative.has(before));

  // The next one to go out, shown on the button
  const upcoming = card.done
    ? []
    : [...custom.map(({ at }) => at), ...[...relative.keys(), ...(automatic === null ? [] : [automatic])].flatMap((before) => momentOf(before) ?? [])]
        .filter((at) => at > now)
        .sort((a, b) => a.getTime() - b.getTime());
  const next = upcoming[0];

  const addWhen = (when: AddReminderInput["when"]) => add.mutate({ cardId: card.id, when });
  const draftAt = draft && toMoment(draft);

  return (
    <Popover onOpenChange={(open) => !open && setDraft(null)}>
      <PopoverTrigger render={<Button variant="outline" size="sm" aria-label={next ? `Reminders, next ${formatMoment(next)}` : "Remind me"} />}>
        {next ? <BellRingIcon className="text-primary" /> : <BellIcon />}
        {next ? <span className="tabular-nums">{formatMoment(next)}</span> : "Remind me"}
      </PopoverTrigger>
      <PopoverContent align="start" className="grid max-h-(--available-height) w-88 max-w-(--available-width) gap-4 overflow-y-auto p-3">
        <div className="grid gap-0.5">
          <p className="text-sm font-medium">Remind me by email</p>
          <p className="text-xs text-muted-foreground">
            {card.done ? "This card is done, so it doesn't send reminders." : "Only you get these, and nobody else sees them."}
          </p>
        </div>

        <section className="grid gap-1.5" aria-label="Before it's due">
          <h4 className={headingClass}>{dueDate ? `Due ${formatDue(dueDate)}` : "Before it's due"}</h4>
          {!dueDate && (
            <p className="text-xs text-muted-foreground">
              {relative.size ? "Your reminders wait here until the card has a due date again." : "Give the card a due date to be reminded before it."}
            </p>
          )}
          {(dueDate || relative.size > 0) && (
            <ul className="grid gap-0.5">
              {offsets
                .filter((before) => dueDate || relative.has(before))
                .map((before) => {
                  const id = relative.get(before);
                  const isAutomatic = before === automatic;
                  const on = id !== undefined || isAutomatic;
                  const at = momentOf(before);
                  const past = at !== null && at <= now;
                  return (
                    <li key={before}>
                      <button
                        type="button"
                        aria-pressed={on}
                        // The automatic one is changed in the account; one set by hand on top of it can still go
                        disabled={busy || (id === undefined && (isAutomatic || past || full))}
                        onClick={() => (id ? remove.mutate({ id }) : addWhen({ before }))}
                        className="flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none"
                      >
                        <span
                          className={cn(
                            "flex size-4 shrink-0 items-center justify-center rounded border",
                            on && "border-primary bg-primary text-primary-foreground",
                            (past || (isAutomatic && !id)) && "opacity-50",
                          )}
                        >
                          {on && <CheckIcon className="size-3" />}
                        </span>
                        <span className={cn("flex-1", past && "text-muted-foreground")}>{offsetLabel(before)}</span>
                        {at && <span className="text-xs text-muted-foreground tabular-nums">{past ? "Passed" : formatMoment(at)}</span>}
                      </button>
                    </li>
                  );
                })}
            </ul>
          )}
          {dueDate && automatic !== null && (
            <p className="text-xs text-muted-foreground">
              “{offsetLabel(automatic)}” is on because you&apos;re assigned.{" "}
              <Link href={accountPath} className="underline underline-offset-2 hover:text-foreground">
                Change in your account
              </Link>
            </p>
          )}
        </section>

        <section className="grid gap-1.5" aria-label="At a date of your choice">
          <h4 className={headingClass}>On a date</h4>
          {custom.length > 0 && (
            <ul className="grid gap-0.5">
              {custom.map(({ id, at }) => (
                <li key={id} className="flex items-center gap-2 rounded-md py-0.5 pr-0.5 pl-1.5 text-sm hover:bg-muted/50">
                  <BellIcon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="flex-1 tabular-nums">{formatMoment(at)}</span>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Remove the reminder on ${formatMoment(at)}`}
                    title="Remove"
                    disabled={busy}
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => remove.mutate({ id })}
                  >
                    <XIcon />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-1.5">
            {quickMoments().map(({ label, at }) => (
              <Button key={label} variant="secondary" size="xs" disabled={busy || full} onClick={() => addWhen({ at: at().toISOString() })}>
                {label}
              </Button>
            ))}
          </div>
          {/* The picker is borderless on the card's rows; here it stands on its own, so it gets its outline */}
          <div className="**:data-[slot=popover-trigger]:border-input">
            <DatePicker
              label="Reminder date"
              value={draft}
              canEdit={!full}
              withTime
              badge={<></>}
              open={picking}
              onOpenChange={setPicking}
              // A reminder always has a time; it starts in the morning
              onChange={(value) => setDraft(value ? { date: value.date, time: value.time ?? DAY_REMINDER_TIME } : null)}
            />
          </div>
          {draftAt && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">{draftAt <= now ? "This time has already passed." : ""}</span>
              <Button
                size="sm"
                disabled={busy || draftAt <= now}
                onClick={() => add.mutate({ cardId: card.id, when: { at: draftAt.toISOString() } }, { onSuccess: () => setDraft(null) })}
              >
                <PlusIcon /> Add reminder
              </Button>
            </div>
          )}
          {full && <p className="text-xs text-muted-foreground">A card can have up to {MAX_REMINDERS_PER_CARD} of your reminders.</p>}
        </section>
      </PopoverContent>
    </Popover>
  );
}
