import { useMemo } from "react";
import type { BoardContent } from "@/trpc/types";
import { dueStatus, type DueStatus } from "../card-features/due-date";
import { useBoardFilter } from "../filter/board-filter";

export type DueCard = {
  id: string;
  title: string;
  date: string;
  done: boolean;
  status: DueStatus;
  list: string;
  section: string;
};

// Cards with a due date that pass the board's filter, in board order, plus an index by day
export function useDueCards(content: BoardContent | undefined) {
  const { matches } = useBoardFilter();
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
            done: card.done,
            status: dueStatus(due, card.done),
            list: list.name,
            section: section.name,
          });
        }
      }
    }
    const byDay = new Map<string, DueCard[]>();
    for (const card of cards) byDay.set(card.date, [...(byDay.get(card.date) ?? []), card]);
    return { cards, byDay };
  }, [content, matches]);
}
