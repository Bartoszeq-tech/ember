"use client";

import { useRef, useState } from "react";
import { ChevronDownIcon, ClockIcon, Trash2Icon } from "lucide-react";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

// The date and time triggers (of due dates and date fields) look like the custom field editors: borderless until hovered, the same height
export const dueTriggerClass = cn(
  "group/due flex h-8 items-center gap-2 rounded-lg border border-transparent px-2.5 text-left text-sm outline-none transition-colors",
  "hover:border-input focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:border-input dark:hover:bg-input/30",
  "disabled:cursor-default disabled:hover:border-transparent dark:disabled:hover:bg-transparent",
);

export function DueTriggerChevron() {
  return (
    <ChevronDownIcon className="ml-auto size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/due:opacity-100 group-data-popup-open/due:opacity-100" />
  );
}

// Times are stored as 24-hour "HH:MM"
const toTime = (hours: number, minutes: number) => [hours, minutes].map((part) => String(part).padStart(2, "0")).join(":");

const splitTime = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return { hours: hours!, minutes: minutes! };
};

export function formatTime(time: string) {
  const { hours, minutes } = splitTime(time);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });
}

// Reads what people type: "17:30", "1730", "17", "5:30 pm", "5p". Null when it isn't a time
export function parseTime(text: string): string | null {
  const match = /^(\d{1,2})(?:[:.]?(\d{2}))?\s*(?:([ap])\.?(?:m\.?)?)?$/i.exec(text.trim());
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  const period = match[3]?.toLowerCase();
  if (period) {
    if (hours < 1 || hours > 12) return null;
    hours = (hours % 12) + (period === "p" ? 12 : 0);
  }
  return hours < 24 && minutes < 60 ? toTime(hours, minutes) : null;
}

const quickTimes = [
  { label: "Morning", time: "09:00" },
  { label: "Noon", time: "12:00" },
  { label: "Afternoon", time: "15:00" },
  { label: "Evening", time: "18:00" },
  { label: "Night", time: "21:00" },
];

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = Array.from({ length: 12 }, (_, index) => index * 5);

type Period = "AM" | "PM";
const periods = [
  { value: "AM", label: "AM" },
  { value: "PM", label: "PM" },
] as const satisfies { value: Period; label: string }[];

function TimeGrid({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="grid gap-1.5">
      <span aria-hidden className="text-[0.8rem] text-muted-foreground">{label}</span>
      <div className="grid grid-cols-6 gap-1">{children}</div>
    </div>
  );
}

function TimeCell({ selected, ...props }: { selected: boolean } & Omit<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return <Button variant={selected ? "default" : "ghost"} size="icon" aria-pressed={selected} className="font-normal tabular-nums" {...props} />;
}

// The optional time beside a date, picked in a popover laid out like the date's
export function DueTimePicker({ label, time, onChange }: { label: string; time?: string; onChange: (time: string | undefined) => void }) {
  const [open, setOpen] = useState(false);
  // What's being typed, or null while the field just shows the time
  const [draft, setDraft] = useState<string | null>(null);
  // AM or PM for the first hour picked; once there's a time, it decides
  const [emptyPeriod, setEmptyPeriod] = useState<Period>("AM");
  const inputRef = useRef<HTMLInputElement>(null);

  const typed = draft === null ? null : parseTime(draft);
  const current = typed ?? time;
  const parts = current ? splitTime(current) : null;
  const period: Period = parts ? (parts.hours < 12 ? "AM" : "PM") : emptyPeriod;

  function change(next: string | undefined) {
    setDraft(null);
    if (next !== time) onChange(next);
  }

  function pick(next: string | undefined) {
    change(next);
    setOpen(false);
  }

  function changePeriod(next: Period) {
    if (parts) change(toTime((parts.hours % 12) + (next === "PM" ? 12 : 0), parts.minutes));
    else setEmptyPeriod(next);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next, details) => {
        setOpen(next);
        // Leaving keeps a typed time; Escape drops it
        if (!next) {
          if (typed && details.reason !== "escape-key") change(typed);
          else setDraft(null);
        }
      }}
    >
      <PopoverTrigger aria-label={time ? `${label}, ${formatTime(time)}` : `Add ${label.toLowerCase()}`} className={cn(dueTriggerClass, "shrink-0")}>
        <ClockIcon className="size-4 shrink-0 text-muted-foreground" />
        {time ? <span className="font-medium tabular-nums">{formatTime(time)}</span> : <span className="text-muted-foreground">Add time</span>}
        <DueTriggerChevron />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-auto max-w-(--available-width) overflow-hidden p-0"
        // Ready to type, without bringing up the keyboard on touch screens
        initialFocus={(openType) => (openType === "touch" ? true : inputRef.current)}
      >
        <div className="flex flex-col sm:flex-row">
          <div className="flex gap-1 overflow-x-auto border-b p-2 sm:w-40 sm:flex-col sm:border-r sm:border-b-0">
            {quickTimes.map((quick) => (
              <Button
                key={quick.label}
                variant={current === quick.time ? "secondary" : "ghost"}
                size="sm"
                className="shrink-0 justify-between font-normal sm:w-full"
                onClick={() => pick(quick.time)}
              >
                {quick.label}
                <span className="hidden text-xs text-muted-foreground tabular-nums sm:inline">{formatTime(quick.time)}</span>
              </Button>
            ))}
          </div>
          <div className="grid content-between">
            <div className="grid gap-3 p-3">
              <div className="flex items-center gap-2">
                <Input
                  ref={inputRef}
                  aria-label="Time"
                  placeholder="e.g. 5:30 PM"
                  autoComplete="off"
                  className="h-8 w-28 flex-1 tabular-nums"
                  value={draft ?? (time ? formatTime(time) : "")}
                  aria-invalid={Boolean(draft?.trim()) && !typed}
                  onFocus={(event) => event.currentTarget.select()}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    if (draft === null) setOpen(false);
                    else if (typed) pick(typed);
                    else if (!draft.trim()) pick(undefined);
                  }}
                />
                <SegmentedControl label="AM or PM" options={periods.slice()} value={period} onChange={changePeriod} />
              </div>
              <TimeGrid label="Hour">
                {HOURS.map((hour) => (
                  <TimeCell
                    key={hour}
                    selected={parts !== null && (parts.hours % 12 || 12) === hour}
                    aria-label={`${hour} ${period}`}
                    onClick={() => change(toTime((hour % 12) + (period === "PM" ? 12 : 0), parts?.minutes ?? 0))}
                  >
                    {hour}
                  </TimeCell>
                ))}
              </TimeGrid>
              <TimeGrid label="Minute">
                {MINUTES.map((minute) => (
                  <TimeCell
                    key={minute}
                    selected={parts?.minutes === minute}
                    disabled={!parts}
                    aria-label={`${minute} minutes`}
                    onClick={() => parts && pick(toTime(parts.hours, minute))}
                  >
                    {String(minute).padStart(2, "0")}
                  </TimeCell>
                ))}
              </TimeGrid>
            </div>
            {time && (
              <div className="flex justify-end border-t px-3 py-2">
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive" onClick={() => pick(undefined)}>
                  <Trash2Icon /> Remove time
                </Button>
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
