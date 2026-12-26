"use client";

import { Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { formatDay, formatDue, fromDay, localDay, relativeDay, toDay, type DateValue } from "./dates";
import { DueTimePicker, DueTriggerChevron, dueTriggerClass } from "./due-time";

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

type DatePickerProps = {
  // Read out by screen readers, e.g. "Due date"
  label: string;
  value: DateValue | null;
  // Undefined removes the date
  onChange: (value: DateValue | undefined) => void;
  canEdit: boolean;
  // Offers an optional time beside the date
  withTime: boolean;
  // Shown after the date instead of how far away it is
  badge?: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// A date picked in a calendar popover, optionally with a time; used by the due date and by date fields
export function DatePicker({ label, value, onChange, canEdit, withTime, badge, open, onOpenChange: setOpen }: DatePickerProps) {
  const selected = value ? fromDay(value.date) : undefined;

  function pick(day: string) {
    // Moving the date keeps its time
    onChange({ ...value, date: day });
    setOpen(false);
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      <div className="max-w-64 min-w-40 flex-1">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger disabled={!canEdit} className={cn(dueTriggerClass, "w-full")}>
            <span className="sr-only">{label}:</span>
            {value ? (
              <>
                <span className="truncate font-medium">{canEdit ? formatDay(value.date) : formatDue(value)}</span>
                {badge ?? <span className="truncate text-xs text-muted-foreground">{relativeDay(value.date)}</span>}
              </>
            ) : (
              <span className="text-muted-foreground">{canEdit ? "Pick a date" : "Empty"}</span>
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
                        onChange(undefined);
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
      </div>
      {value && canEdit && withTime && (
        <DueTimePicker label={`${label} time`} time={value.time} onChange={(time) => onChange(time ? { date: value.date, time } : { date: value.date })} />
      )}
    </div>
  );
}
