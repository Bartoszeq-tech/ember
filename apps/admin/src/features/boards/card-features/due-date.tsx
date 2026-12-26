"use client";

import { useState, useSyncExternalStore } from "react";
import type { CardFeatureValue } from "@ember/contracts";
import { CalendarIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { DueTimePicker, DueTriggerChevron, dueTriggerClass, formatTime } from "./due-time";
import { FaceBadge } from "./face-badge";
import { defineCardFeatureUI } from "./types";

export type DueDate = CardFeatureValue<"dueDate">;
export type DueStatus = "done" | "overdue" | "soon" | "upcoming";

// A Date as the YYYY-MM-DD calendar day it falls on locally
export const toDay = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");

// A YYYY-MM-DD day as local midnight; never parsed as UTC, which would shift it a day west of Greenwich
export const fromDay = (day: string) => {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year!, month! - 1, date);
};

export const localDay = (offset = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return toDay(date);
};

const DAY_MS = 24 * 60 * 60 * 1000;

// "Today", "Tomorrow", "in 5 days", "3 days ago"; Math.round absorbs daylight-saving hours
export function relativeDay(day: string) {
  const days = Math.round((fromDay(day).getTime() - fromDay(localDay()).getTime()) / DAY_MS);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}

// Shortcuts beside the calendar: today, tomorrow, the coming Monday, and a week or two out
function quickDays() {
  const today = new Date();
  const toMonday = ((8 - today.getDay()) % 7) || 7;
  return [
    { label: "Today", day: localDay() },
    { label: "Tomorrow", day: localDay(1) },
    { label: "Next Monday", day: localDay(toMonday) },
    { label: "In a week", day: localDay(7) },
    { label: "In 2 weeks", day: localDay(14) },
  ];
}

// Orders due dates as plain strings; a day without a time is due by its end, so it sorts after that day's times
export const dueKey = ({ date, time }: DueDate) => `${date}T${time ?? "24:00"}`;

// Past its time, or past its whole day when it has no time
export function isOverdue(due: DueDate) {
  const now = new Date();
  const time = [now.getHours(), now.getMinutes()].map((part) => String(part).padStart(2, "0")).join(":");
  return dueKey(due) <= `${toDay(now)}T${time}`;
}

// Re-renders the component every minute, so a card turns overdue on screen when its time passes
const subscribeMinute = (onChange: () => void) => {
  const timer = setInterval(onChange, 5_000);
  return () => clearInterval(timer);
};
export const useMinute = () => useSyncExternalStore(subscribeMinute, () => Math.floor(Date.now() / 60_000), () => 0);

// `done` is the card's status
export function dueStatus(due: DueDate, done: boolean): DueStatus {
  const { date } = due;
  if (done) return "done";
  if (isOverdue(due)) return "overdue";
  if (date <= localDay(1)) return "soon";
  return "upcoming";
}

export function formatDay(date: string) {
  const day = fromDay(date);
  const sameYear = day.getFullYear() === new Date().getFullYear();
  return day.toLocaleDateString("en", { month: "short", day: "numeric", year: sameYear ? undefined : "numeric" });
}

// "Jan 31", or "Jan 31, 5:30 PM" with a time
export const formatDue = ({ date, time }: DueDate) => (time ? `${formatDay(date)}, ${formatTime(time)}` : formatDay(date));

export const statusStyles: Record<DueStatus, { className: string; label: string }> = {
  done: { className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300", label: "Done" },
  overdue: { className: "bg-red-500/15 text-red-700 dark:text-red-300", label: "Overdue" },
  soon: { className: "bg-amber-500/20 text-amber-800 dark:text-amber-300", label: "Due soon" },
  upcoming: { className: "", label: "Upcoming" },
};

// A due date coloured by its status, for table cells
export function DueLabel({ due, done }: { due: DueDate; done: boolean }) {
  useMinute();
  return <span className={cn("rounded px-1.5 py-0.5 text-xs whitespace-nowrap", statusStyles[dueStatus(due, done)].className)}>{formatDue(due)}</span>;
}

export const dueDateUI = defineCardFeatureUI<"dueDate">({
  property: true,
  label: "Due date",
  icon: CalendarIcon,
  description: "When it's due; shows on the calendar",
  keywords: ["deadline", "date", "calendar", "schedule", "when"],
  Face: function DueDateFace({ face, card }) {
    useMinute();
    const status = statusStyles[dueStatus(face, card.done)];
    return (
      <FaceBadge icon={CalendarIcon} label={`Due ${formatDue(face)} · ${status.label}`} className={status.className}>
        {formatDue(face)}
      </FaceBadge>
    );
  },
  Section: function DueDateSection({ value, canEdit, save, remove, discard, card }) {
    // A date just added from the "Add" menu opens straight into the picker; closing it without a pick drops it
    const [open, setOpen] = useState(value === null && canEdit);
    useMinute();
    const status = value ? dueStatus(value, card.done) : null;
    const selected = value ? fromDay(value.date) : undefined;

    function pick(day: string) {
      // Moving the date keeps its time
      save({ ...value, date: day });
      setOpen(false);
    }

    const picker = (
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next && value === null) discard();
        }}
      >
        <PopoverTrigger disabled={!canEdit} className={cn(dueTriggerClass, "w-full")}>
          {value ? (
            <>
              <span className="truncate font-medium">{canEdit ? formatDay(value.date) : formatDue(value)}</span>
              {status && status !== "upcoming" ? (
                <span className={cn("shrink-0 rounded px-1.5 py-0.5 text-xs font-medium", statusStyles[status].className)}>{statusStyles[status].label}</span>
              ) : (
                <span className="truncate text-xs text-muted-foreground">{relativeDay(value.date)}</span>
              )}
            </>
          ) : (
            <span className="text-muted-foreground">Pick a date</span>
          )}
          {canEdit && <DueTriggerChevron />}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto overflow-hidden p-0">
          <div className="flex flex-col sm:flex-row">
            <div className="flex gap-1 overflow-x-auto border-b p-2 sm:w-36 sm:flex-col sm:border-r sm:border-b-0">
              {quickDays().map(({ label, day }) => (
                <Button
                  key={label}
                  variant={value?.date === day ? "secondary" : "ghost"}
                  size="sm"
                  className="shrink-0 justify-between font-normal sm:w-full"
                  onClick={() => pick(day)}
                >
                  {label}
                  <span className="hidden text-xs text-muted-foreground tabular-nums sm:inline">{fromDay(day).toLocaleDateString("en", { weekday: "short" })}</span>
                </Button>
              ))}
            </div>
            <div className="grid">
              <Calendar
                mode="single"
                selected={selected}
                defaultMonth={selected}
                onSelect={(date) => date && pick(toDay(date))}
                autoFocus
              />
              {value && (
                <div className="flex items-center justify-between gap-2 border-t px-3 py-2">
                  <span className="text-xs text-muted-foreground">{relativeDay(value.date)}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => {
                      setOpen(false);
                      remove();
                    }}
                  >
                    <Trash2Icon /> Remove date
                  </Button>
                </div>
              )}
            </div>
          </div>
        </PopoverContent>
      </Popover>
    );

    return (
      <div className="flex flex-wrap items-center gap-1">
        <div className="max-w-64 min-w-40 flex-1">{picker}</div>
        {value && canEdit && <DueTimePicker time={value.time} onChange={(time) => save(time ? { date: value.date, time } : { date: value.date })} />}
      </div>
    );
  },
});
