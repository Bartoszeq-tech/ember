"use client";

import { CalendarCheckIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { addDays, formatShortDay, fromKey, toKey, today } from "./dates";
import { CalendarEvent } from "./calendar-event";
import type { DueCard } from "./use-due-cards";

const HORIZON_DAYS = 30;

type Group = { label: string; cards: DueCard[]; showDate: boolean };

function groupUpcoming(cards: DueCard[]): Group[] {
  const now = today();
  const keys = { today: toKey(now), tomorrow: toKey(addDays(now, 1)), week: toKey(addDays(now, 7)), horizon: toKey(addDays(now, HORIZON_DAYS)) };
  const open = cards.filter((card) => !card.done && card.date <= keys.horizon);
  const overdue = (card: DueCard) => card.status === "overdue";
  const groups: Group[] = [
    { label: "Overdue", cards: open.filter(overdue), showDate: true },
    { label: "Today", cards: open.filter((card) => card.date === keys.today && !overdue(card)), showDate: false },
    { label: "Tomorrow", cards: open.filter((card) => card.date === keys.tomorrow), showDate: false },
    { label: "Next 7 days", cards: open.filter((card) => card.date > keys.tomorrow && card.date <= keys.week), showDate: true },
    { label: "Later this month", cards: open.filter((card) => card.date > keys.week), showDate: true },
  ];
  return groups.filter((group) => group.cards.length);
}

// What's due soon and not done yet, nearest first
export function UpcomingPanel({ cards, className }: { cards: DueCard[]; className?: string }) {
  const groups = groupUpcoming(cards);
  return (
    <Card size="sm" className={className}>
      <CardHeader>
        <CardTitle>Upcoming</CardTitle>
        <CardDescription>Open cards due in the next {HORIZON_DAYS} days</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {groups.length === 0 && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CalendarCheckIcon className="size-4" /> Nothing due. Enjoy the quiet.
          </p>
        )}
        {groups.map((group) => (
          <section key={group.label} className="grid gap-1.5">
            <h3 className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span className={group.label === "Overdue" ? "text-red-600 dark:text-red-400" : undefined}>{group.label}</span>
              <span className="tabular-nums">{group.cards.length}</span>
            </h3>
            {group.cards.map((card) => (
              <CalendarEvent
                key={card.id}
                card={card}
                variant="full"
                aside={group.showDate ? <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{formatShortDay(fromKey(card.date))}</span> : undefined}
              />
            ))}
          </section>
        ))}
      </CardContent>
    </Card>
  );
}
