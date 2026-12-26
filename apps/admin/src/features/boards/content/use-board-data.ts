"use client";

import { useMemo } from "react";
import type { CardFeatureSettings, CardFeatureValue, CardFeatureWithSettings } from "@ember/contracts";
import { trpc } from "@/trpc/client";
import type { BoardContent } from "@/trpc/types";
import { findCard, useBoardContent } from "./board-content-provider";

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

type CardLinks = CardFeatureValue<"links">;

// Every link on the board grouped by the card it points to, worked out once per version of the board
const incomingLinks = new WeakMap<BoardContent, Map<string, CardLinks>>();

function readIncomingLinks(content: BoardContent) {
  const known = incomingLinks.get(content);
  if (known) return known;
  const byTarget = new Map<string, CardLinks>();
  for (const card of content.sections.flatMap((section) => section.lists.flatMap((list) => list.cards))) {
    for (const link of card.faces.links ?? []) {
      if (link.oneWay) continue;
      byTarget.set(link.cardId, [...(byTarget.get(link.cardId) ?? []), { cardId: card.id, type: link.type }]);
    }
  }
  incomingLinks.set(content, byTarget);
  return byTarget;
}

const NO_LINKS: CardLinks = [];

// Links other cards have to this one, as those cards store them; `cardId` is the other card
export function useIncomingLinks(cardId: string) {
  const { boardId } = useBoardContent();
  const content = trpc.boards.content.useQuery({ id: boardId }).data;
  return (content && readIncomingLinks(content).get(cardId)) ?? NO_LINKS;
}

// Another card's own links as they are now, for changing a link from its other end
export function useLinksOf() {
  const { boardId } = useBoardContent();
  const utils = trpc.useUtils();
  return (cardId: string): CardLinks => {
    const content = utils.boards.content.getData({ id: boardId });
    const found = content && findCard(content, cardId);
    return found?.list.cards[found.index]?.faces.links ?? NO_LINKS;
  };
}

// The faces of every card on the board, for counting how often labels and field values are used
export function useBoardCardFaces() {
  const { boardId } = useBoardContent();
  const content = trpc.boards.content.useQuery({ id: boardId }).data;
  return useMemo(() => content?.sections.flatMap((section) => section.lists.flatMap((list) => list.cards.map((card) => card.faces))) ?? [], [content]);
}
