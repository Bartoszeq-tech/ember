"use client";

import { useState, useSyncExternalStore } from "react";
import type { CardFeatureValue } from "@ember/contracts";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { DatePicker } from "./date-picker";
import { dueKey, formatDue, localDay, toDay } from "./dates";
import { FaceBadge } from "./face-badge";
import { defineCardFeatureUI } from "./types";

export type DueDate = CardFeatureValue<"dueDate">;
export type DueStatus = "done" | "overdue" | "soon" | "upcoming";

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

    return (
      <DatePicker
        label="Due date"
        value={value}
        canEdit={canEdit}
        withTime
        badge={
          status && status !== "upcoming" ? (
            <span className={cn("shrink-0 rounded px-1.5 py-0.5 text-xs font-medium", statusStyles[status].className)}>{statusStyles[status].label}</span>
          ) : undefined
        }
        onChange={(next) => (next ? save(next) : remove())}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next && value === null) discard();
        }}
      />
    );
  },
});
