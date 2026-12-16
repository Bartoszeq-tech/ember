"use client";

import { useState } from "react";
import type { CardFeatureValue } from "@ember/contracts";
import { CalendarIcon, ChevronDownIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { FaceBadge } from "./face-badge";
import { defineCardFeatureUI } from "./types";

type DueDate = CardFeatureValue<"dueDate">;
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

// Dates are calendar days, so plain string comparison orders them. `done` is the card's status
export function dueStatus({ date }: DueDate, done: boolean): DueStatus {
  if (done) return "done";
  if (date < localDay()) return "overdue";
  if (date <= localDay(1)) return "soon";
  return "upcoming";
}

export function formatDay(date: string) {
  const day = fromDay(date);
  const sameYear = day.getFullYear() === new Date().getFullYear();
  return day.toLocaleDateString("en", { month: "short", day: "numeric", year: sameYear ? undefined : "numeric" });
}

export const statusStyles: Record<DueStatus, { className: string; label: string }> = {
  done: { className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300", label: "Done" },
  overdue: { className: "bg-red-500/15 text-red-700 dark:text-red-300", label: "Overdue" },
  soon: { className: "bg-amber-500/20 text-amber-800 dark:text-amber-300", label: "Due soon" },
  upcoming: { className: "", label: "Upcoming" },
};

export const dueDateUI = defineCardFeatureUI<"dueDate">({
  property: true,
  label: "Due date",
  icon: CalendarIcon,
  description: "When it's due; shows on the calendar",
  keywords: ["deadline", "date", "calendar", "schedule", "when"],
  Face: ({ face, card }) => {
    const status = statusStyles[dueStatus(face, card.done)];
    return (
      <FaceBadge icon={CalendarIcon} label={`Due ${formatDay(face.date)} · ${status.label}`} className={status.className}>
        {formatDay(face.date)}
      </FaceBadge>
    );
  },
  Section: function DueDateSection({ value, canEdit, save, remove, discard, card }) {
    // A date just added from the "Add" menu opens straight into the picker; closing it without a pick drops it
    const [open, setOpen] = useState(value === null && canEdit);
    const status = value ? dueStatus(value, card.done) : null;
    const selected = value ? fromDay(value.date) : undefined;

    function pick(day: string) {
      save({ date: day });
      setOpen(false);
    }

    return (
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next && value === null) discard();
        }}
      >
        {/* Looks like the custom field editors: borderless until hovered, the same height and left edge */}
        <PopoverTrigger
          disabled={!canEdit}
          className={cn(
            "group/due flex h-8 w-full max-w-64 items-center gap-2 rounded-lg border border-transparent px-2.5 text-left text-sm outline-none transition-colors",
            "hover:border-input focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:border-input dark:hover:bg-input/30",
            "disabled:cursor-default disabled:hover:border-transparent dark:disabled:hover:bg-transparent",
          )}
        >
          {value ? (
            <>
              <span className="font-medium">{formatDay(value.date)}</span>
              {status && status !== "upcoming" ? (
                <span className={cn("rounded px-1.5 py-0.5 text-xs font-medium", statusStyles[status].className)}>{statusStyles[status].label}</span>
              ) : (
                <span className="truncate text-xs text-muted-foreground">{relativeDay(value.date)}</span>
              )}
            </>
          ) : (
            <span className="text-muted-foreground">Pick a date</span>
          )}
          {canEdit && <ChevronDownIcon className="ml-auto size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/due:opacity-100 group-data-popup-open/due:opacity-100" />}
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
  },
});
