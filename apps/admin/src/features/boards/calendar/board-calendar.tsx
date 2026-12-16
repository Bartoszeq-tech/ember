"use client";

import { useState } from "react";
import { CalendarDaysIcon, CalendarIcon, CalendarRangeIcon, ChevronLeftIcon, ChevronRightIcon, InfoIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import { useBoardContent } from "../content/board-content-provider";
import { CalendarEvent } from "./calendar-event";
import {
  addDays,
  addMonths,
  formatLongDay,
  formatMonth,
  formatWeek,
  formatWeekday,
  monthGrid,
  range,
  sameMonth,
  startOfWeek,
  toKey,
  today,
} from "./dates";
import { UpcomingPanel } from "./upcoming-panel";
import { useDueCards, type DueCard } from "./use-due-cards";

type Mode = "day" | "week" | "month";

const MODE_KEY = "ember:calendar-mode";
const MONTH_CELL_LIMIT = 3;

const modes = [
  { value: "day", label: "Day", icon: CalendarIcon },
  { value: "week", label: "Week", icon: CalendarRangeIcon },
  { value: "month", label: "Month", icon: CalendarDaysIcon },
] as const satisfies { value: Mode; label: string; icon: typeof CalendarIcon }[];

// Remembers the last mode per browser
function useMode() {
  const [mode, setMode] = useState<Mode>(() => {
    try {
      const saved = localStorage.getItem(MODE_KEY);
      return saved === "day" || saved === "week" || saved === "month" ? saved : "month";
    } catch {
      return "month";
    }
  });
  const change = (next: Mode) => {
    setMode(next);
    try {
      localStorage.setItem(MODE_KEY, next);
    } catch {
      // Not remembered, but still switches
    }
  };
  return [mode, change] as const;
}

function DayNumber({ date, onClick, large }: { date: Date; onClick?: () => void; large?: boolean }) {
  const isToday = toKey(date) === toKey(today());
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Show ${formatLongDay(date)}`}
      aria-current={isToday ? "date" : undefined}
      className={cn(
        "inline-flex items-center justify-center rounded-full font-medium tabular-nums outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
        large ? "size-9 text-lg" : "size-6 text-xs",
        isToday && "bg-primary text-primary-foreground hover:bg-primary/90",
      )}
    >
      {date.getDate()}
    </button>
  );
}

function MonthView({ cursor, byDay, showDay }: { cursor: Date; byDay: Map<string, DueCard[]>; showDay: (date: Date) => void }) {
  const days = monthGrid(cursor);
  return (
    <div className="overflow-hidden rounded-xl border">
      <div className="grid grid-cols-7 border-b bg-muted/40">
        {days.slice(0, 7).map((day) => (
          <div key={day.getDay()} className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
            {formatWeekday(day)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 [&>*:nth-child(7n)]:border-r-0">
        {days.map((day) => {
          const cards = byDay.get(toKey(day)) ?? [];
          const hidden = cards.length - MONTH_CELL_LIMIT;
          return (
            <div
              key={toKey(day)}
              className={cn("grid min-h-28 min-w-0 content-start gap-1 border-r border-b p-1.5", !sameMonth(day, cursor) && "bg-muted/30 text-muted-foreground")}
            >
              <DayNumber date={day} onClick={() => showDay(day)} />
              {cards.slice(0, hidden > 0 ? MONTH_CELL_LIMIT - 1 : MONTH_CELL_LIMIT).map((card) => (
                <CalendarEvent key={card.id} card={card} />
              ))}
              {hidden > 0 && (
                <button
                  type="button"
                  onClick={() => showDay(day)}
                  className="rounded px-1.5 text-left text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  +{hidden + 1} more
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WeekView({ cursor, byDay, showDay }: { cursor: Date; byDay: Map<string, DueCard[]>; showDay: (date: Date) => void }) {
  return (
    <div className="grid overflow-hidden rounded-xl border md:grid-cols-7">
      {range(startOfWeek(cursor), 7).map((day) => {
        const cards = byDay.get(toKey(day)) ?? [];
        return (
          <section key={toKey(day)} aria-label={formatLongDay(day)} className="flex min-w-0 flex-col border-b md:min-h-96 md:border-r md:border-b-0 md:last:border-r-0">
            <header className="flex items-center gap-2 border-b bg-muted/40 px-2 py-1.5">
              <span className="text-xs font-medium text-muted-foreground">{formatWeekday(day)}</span>
              <DayNumber date={day} onClick={() => showDay(day)} />
            </header>
            <div className="grid content-start gap-1 p-1.5">
              {cards.map((card) => (
                <CalendarEvent key={card.id} card={card} />
              ))}
              {cards.length === 0 && <span className="px-1 py-2 text-xs text-muted-foreground/60 md:hidden">Nothing due</span>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function DayView({ cursor, byDay }: { cursor: Date; byDay: Map<string, DueCard[]> }) {
  const cards = byDay.get(toKey(cursor)) ?? [];
  const open = cards.filter((card) => !card.done);
  const done = cards.filter((card) => card.done);
  return (
    <div className="grid min-h-96 content-start gap-4 rounded-xl border p-4">
      <div className="flex items-center gap-3">
        <DayNumber date={cursor} large />
        <div>
          <p className="font-medium">{formatWeekday(cursor, "long")}</p>
          <p className="text-sm text-muted-foreground">
            {cards.length === 0 ? "Nothing due" : `${cards.length} ${cards.length === 1 ? "card" : "cards"} due${done.length ? `, ${done.length} done` : ""}`}
          </p>
        </div>
      </div>
      {open.length > 0 && (
        <div className="grid gap-2">
          {open.map((card) => (
            <CalendarEvent key={card.id} card={card} variant="full" />
          ))}
        </div>
      )}
      {done.length > 0 && (
        <section className="grid gap-2">
          <h3 className="text-xs font-medium text-muted-foreground">Done</h3>
          {done.map((card) => (
            <CalendarEvent key={card.id} card={card} variant="full" />
          ))}
        </section>
      )}
    </div>
  );
}

const step = { day: (date: Date, by: number) => addDays(date, by), week: (date: Date, by: number) => addDays(date, by * 7), month: addMonths };
const titles = { day: formatLongDay, week: (date: Date) => formatWeek(startOfWeek(date)), month: formatMonth };
const periodNames = { day: "day", week: "week", month: "month" };

// The board's cards laid out by due date, with what's coming up beside them
export function BoardCalendar() {
  const { boardId, canEdit } = useBoardContent();
  const content = trpc.boards.content.useQuery({ id: boardId });
  const { cards, byDay } = useDueCards(content.data);
  const [mode, setMode] = useMode();
  const [cursor, setCursor] = useState(today);

  if (content.error) {
    return <ErrorAlert error={content.error} />;
  }
  if (!content.data) {
    return <Skeleton className="h-[32rem] rounded-xl" />;
  }

  const showDay = (date: Date) => {
    setCursor(date);
    setMode("day");
  };

  return (
    <div className="grid min-w-0 gap-6 xl:grid-cols-[1fr_20rem]">
      <div className="grid min-w-0 content-start gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCursor(today())}>
            Today
          </Button>
          <div className="flex items-center">
            <Button variant="ghost" size="icon-sm" aria-label={`Previous ${periodNames[mode]}`} onClick={() => setCursor(step[mode](cursor, -1))}>
              <ChevronLeftIcon />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label={`Next ${periodNames[mode]}`} onClick={() => setCursor(step[mode](cursor, 1))}>
              <ChevronRightIcon />
            </Button>
          </div>
          <h2 className="font-heading text-lg font-semibold" aria-live="polite">
            {titles[mode](cursor)}
          </h2>
          <SegmentedControl label="Calendar range" size="sm" className="ml-auto" value={mode} onChange={setMode} options={modes} />
        </div>

        {cards.length === 0 && (
          <p className="flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
            <InfoIcon className="size-4 shrink-0" />
            {canEdit
              ? "No cards have a due date yet. Open a card, choose Add, then Due date."
              : "No cards on this board have a due date yet."}
          </p>
        )}

        {mode === "month" && <MonthView cursor={cursor} byDay={byDay} showDay={showDay} />}
        {mode === "week" && <WeekView cursor={cursor} byDay={byDay} showDay={showDay} />}
        {mode === "day" && <DayView cursor={cursor} byDay={byDay} />}
      </div>

      <UpcomingPanel cards={cards} className="self-start xl:sticky xl:top-20" />
    </div>
  );
}
