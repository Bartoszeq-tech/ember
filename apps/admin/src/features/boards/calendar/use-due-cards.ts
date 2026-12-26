import { useMemo } from "react";
import type { BoardContent } from "@/trpc/types";
import { dueKey } from "../card-features/dates";
import { dueStatus, useMinute, type DueStatus } from "../card-features/due-date";
import { useBoardFilter } from "../filter/board-filter";

export type DueCard = {
  id: string;
  title: string;
  date: string;
  time?: string;
  done: boolean;
  status: DueStatus;
  list: string;
  section: string;
};

// Cards with a due date that pass the board's filter, plus an index by day. Each day's
// timed cards come first, earliest first; the rest keep the board's order
export function useDueCards(content: BoardContent | undefined) {
  const { matches } = useBoardFilter();
  const minute = useMinute();
  return useMemo(() => {
    const cards: DueCard[] = [];
    for (const section of content?.sections ?? []) {
      for (const list of section.lists) {
        for (const card of list.cards) {
          const due = card.faces.dueDate;
          if (!due || !matches(card, { list: list.name, section: section.name })) continue;
          cards.push({
            id: card.id,
            title: card.title,
            date: due.date,
            time: due.time,
            done: card.done,
            status: dueStatus(due, card.done),
            list: list.name,
            section: section.name,
          });
        }
      }
    }
    cards.sort((a, b) => (dueKey(a) < dueKey(b) ? -1 : dueKey(a) > dueKey(b) ? 1 : 0));
    const byDay = new Map<string, DueCard[]>();
    for (const card of cards) byDay.set(card.date, [...(byDay.get(card.date) ?? []), card]);
    return { cards, byDay };
    // `minute` refreshes the statuses as due times pass
  }, [content, matches, minute]);
}
