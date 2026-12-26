"use client";

import { useMemo } from "react";
import type { CardFeatureSettings, CardFeatureWithSettings } from "@ember/contracts";
import { trpc } from "@/trpc/client";
import { useBoardContent } from "./board-content-provider";

// The board itself (name, members, feature settings), shared with the page's header through the query cache
export function useBoardDetail() {
  const { boardId } = useBoardContent();
  return trpc.boards.byId.useQuery({ id: boardId }).data;
}

// A feature's board-wide settings, e.g. the board's labels, and how to save them
export function useFeatureSettings<K extends CardFeatureWithSettings>(key: K) {
  const board = useBoardDetail();
  const { actions } = useBoardContent();
  const value = board?.featureSettings[key] as CardFeatureSettings<K> | undefined;
  return [value, (next: CardFeatureSettings<K>) => value && void actions.setFeatureSettings(key, next, value)] as const;
}

export type BoardMemberSummary = { id: string; name: string; username: string | null; image: string | null };

export function useBoardMembers(): BoardMemberSummary[] {
  return useBoardDetail()?.members ?? [];
}

export type BoardCardSummary = { id: string; title: string; done: boolean; listId: string; list: string; section: string };

// Every card on the board by id, with where it is; for linking and looking cards up
export function useBoardCards() {
  const { boardId } = useBoardContent();
  const content = trpc.boards.content.useQuery({ id: boardId }).data;
  return useMemo(() => {
    const cards = new Map<string, BoardCardSummary>();
    for (const section of content?.sections ?? []) {
      for (const list of section.lists) {
        for (const card of list.cards) {
          cards.set(card.id, { id: card.id, title: card.title, done: card.done, listId: list.id, list: list.name, section: section.name });
        }
      }
    }
    return cards;
  }, [content]);
}

// The faces of every card on the board, for counting how often labels and field values are used
export function useBoardCardFaces() {
  const { boardId } = useBoardContent();
  const content = trpc.boards.content.useQuery({ id: boardId }).data;
  return useMemo(() => content?.sections.flatMap((section) => section.lists.flatMap((list) => list.cards.map((card) => card.faces))) ?? [], [content]);
}
