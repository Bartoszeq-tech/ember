"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CARD_FEATURES,
  type BoardEvent,
  type CardFeatureSettings,
  type CardFeatureWithSettings,
  type CardFeatureKey,
  type CardFeatures,
  type CardFeatureValue,
} from "@ember/contracts";
import { toast } from "sonner";
import { getErrorMessage } from "@/trpc/errors";
import { clientId } from "@/trpc/client-id";
import { trpc } from "@/trpc/client";
import type { BoardContent, CardData, ListData, SectionData } from "@/trpc/types";

type Live = "connecting" | "live" | "offline";

type BoardContentContextValue = {
  boardId: string;
  canEdit: boolean;
  live: Live;
  actions: ReturnType<typeof useActions>;
  // The card whose window is open (kept in the URL as ?card=…, so it can be linked to)
  openCardId: string | null;
  openCard: (cardId: string) => void;
  closeCard: () => void;
  // The board's "Labels & fields" window, optionally on one feature's tab
  settingsFeature: CardFeatureWithSettings | true | null;
  openFeatureSettings: (feature?: CardFeatureWithSettings) => void;
  closeFeatureSettings: () => void;
};

const BoardContentContext = createContext<BoardContentContextValue | null>(null);

export function useBoardContent() {
  const value = useContext(BoardContentContext);
  if (!value) {
    throw new Error("useBoardContent must be used inside <BoardContentProvider>");
  }
  return value;
}

// ---- Pure helpers for editing the cached board --------------------------------------------------------

export const tempId = () => `temp-${Math.random().toString(36).slice(2)}`;
export const isTemp = (id: string) => id.startsWith("temp-");

const mapSections = (data: BoardContent, fn: (section: SectionData) => SectionData): BoardContent => ({
  sections: data.sections.map(fn),
});
const mapLists = (data: BoardContent, fn: (list: ListData) => ListData) =>
  mapSections(data, (section) => ({ ...section, lists: section.lists.map(fn) }));

export function findCard(data: BoardContent, cardId: string) {
  for (const section of data.sections) {
    for (const list of section.lists) {
      const index = list.cards.findIndex((card) => card.id === cardId);
      if (index !== -1) return { list, index };
    }
  }
  return null;
}

export function findList(data: BoardContent, listId: string) {
  for (const section of data.sections) {
    const index = section.lists.findIndex((list) => list.id === listId);
    if (index !== -1) return { section, index, list: section.lists[index]! };
  }
  return null;
}

export function withFeature<K extends CardFeatureKey>(features: CardFeatures, key: K, value: CardFeatureValue<K> | null) {
  const next: CardFeatures = { ...features };
  if (value === null) delete next[key];
  else (next as Record<string, unknown>)[key] = value;
  return next;
}

export function countCards(lists: ListData[]) {
  return lists.reduce((total, list) => total + list.cards.length, 0);
}

// ---- Sync: optimistic updates, then the server's truth -------------------------------------------------

/**
 * Every change is applied to the cached board right away, then sent. Once this tab has no changes in flight,
 * the board is refetched, so created items get their real ids and concurrent edits by others show up.
 * Live events from other people trigger the same refetch, but never while this tab's own changes are pending,
 * so a half-saved drag can't jump back.
 */
function useSync(boardId: string) {
  const utils = trpc.useUtils();
  const inFlight = useRef(0);
  const key = useMemo(() => ({ id: boardId }), [boardId]);

  const refresh = useCallback(() => {
    void utils.boards.archivedCards.invalidate(key);
    return utils.boards.content.invalidate(key);
  }, [utils, key]);

  const run = useCallback(
    async <T,>(
      apply: ((data: BoardContent) => BoardContent) | null,
      send: () => Promise<T>,
      failure: string,
      // Undoes optimistic changes made outside the board cache, e.g. in an open card window
      rollback?: () => void,
    ) => {
      inFlight.current++;
      const previous = utils.boards.content.getData(key);
      if (apply && previous) {
        await utils.boards.content.cancel(key);
        utils.boards.content.setData(key, (current) => (current ? apply(current) : current));
      }
      try {
        return await send();
      } catch (error) {
        if (previous) {
          utils.boards.content.setData(key, previous);
        }
        rollback?.();
        toast.error(getErrorMessage(error, failure));
        return undefined;
      } finally {
        if (--inFlight.current === 0) {
          void refresh();
        }
      }
    },
    [utils, key, refresh],
  );

  const onRemoteChange = useCallback(() => {
    // Pending changes refetch when they finish, which picks this change up too
    if (inFlight.current === 0) {
      void refresh();
      void utils.cards.byId.invalidate();
    }
  }, [refresh, utils]);

  return { run, refresh, onRemoteChange };
}

function useActions(boardId: string, run: ReturnType<typeof useSync>["run"]) {
  const utils = trpc.useUtils();
  const sections = {
    create: trpc.sections.create.useMutation(),
    rename: trpc.sections.rename.useMutation(),
    move: trpc.sections.move.useMutation(),
    delete: trpc.sections.delete.useMutation(),
  };
  const lists = {
    create: trpc.lists.create.useMutation(),
    rename: trpc.lists.rename.useMutation(),
    move: trpc.lists.move.useMutation(),
    delete: trpc.lists.delete.useMutation(),
  };
  const cards = {
    create: trpc.cards.create.useMutation(),
    update: trpc.cards.update.useMutation(),
    move: trpc.cards.move.useMutation(),
    archive: trpc.cards.archive.useMutation(),
    restore: trpc.cards.restore.useMutation(),
    delete: trpc.cards.delete.useMutation(),
    setFeature: trpc.cards.setFeature.useMutation(),
    setDone: trpc.cards.setDone.useMutation(),
  };

  const setFeatureSettings = trpc.boards.setFeatureSettings.useMutation();

  // Applies a change to an open card window right away; returns how to undo it
  function patchOpenCard(cardId: string, patch: (card: NonNullable<ReturnType<typeof utils.cards.byId.getData>>) => object) {
    const previous = utils.cards.byId.getData({ id: cardId });
    if (previous) utils.cards.byId.setData({ id: cardId }, { ...previous, ...patch(previous) });
    return () => {
      if (previous) utils.cards.byId.setData({ id: cardId }, previous);
    };
  }
  const settleCard = (cardId: string) => void utils.cards.byId.invalidate({ id: cardId });

  const restoreCard = async (id: string) => {
    const restored = await run(null, () => cards.restore.mutateAsync({ id }), "Could not restore the card");
    if (restored) toast.success(`Restored to “${restored.list}”`);
    settleCard(id);
  };

  return {
    createSection: (name: string) =>
      run(
        (data) => ({ sections: [...data.sections, { id: tempId(), name, lists: [] }] }),
        () => sections.create.mutateAsync({ boardId, name }),
        "Could not add the section",
      ),
    renameSection: (id: string, name: string) =>
      run(
        (data) => mapSections(data, (section) => (section.id === id ? { ...section, name } : section)),
        () => sections.rename.mutateAsync({ id, name }),
        "Could not rename the section",
      ),
    // `next` is the board as it looks after the drop
    moveSection: (id: string, index: number, next: BoardContent) =>
      run(() => next, () => sections.move.mutateAsync({ id, index }), "Could not move the section"),
    deleteSection: (id: string) =>
      run(
        (data) => ({ sections: data.sections.filter((section) => section.id !== id) }),
        () => sections.delete.mutateAsync({ id }),
        "Could not delete the section",
      ),

    createList: (sectionId: string, name: string) =>
      run(
        (data) =>
          mapSections(data, (section) =>
            section.id === sectionId ? { ...section, lists: [...section.lists, { id: tempId(), name, cards: [] }] } : section,
          ),
        () => lists.create.mutateAsync({ sectionId, name }),
        "Could not add the list",
      ),
    renameList: (id: string, name: string) =>
      run(
        (data) => mapLists(data, (list) => (list.id === id ? { ...list, name } : list)),
        () => lists.rename.mutateAsync({ id, name }),
        "Could not rename the list",
      ),
    moveList: (id: string, sectionId: string, index: number, next: BoardContent) =>
      run(() => next, () => lists.move.mutateAsync({ id, sectionId, index }), "Could not move the list"),
    deleteList: (id: string) =>
      run(
        (data) => mapSections(data, (section) => ({ ...section, lists: section.lists.filter((list) => list.id !== id) })),
        () => lists.delete.mutateAsync({ id }),
        "Could not delete the list",
      ),

    createCard: (listId: string, title: string) =>
      run(
        (data) => mapLists(data, (list) => (list.id === listId ? { ...list, cards: [...list.cards, { id: tempId(), title, done: false, faces: {} }] } : list)),
        () => cards.create.mutateAsync({ listId, title }),
        "Could not add the card",
      ),
    updateCard: (id: string, title: string) => {
      const rollback = patchOpenCard(id, () => ({ title }));
      return run(
        (data) => mapLists(data, (list) => ({ ...list, cards: list.cards.map((card: CardData) => (card.id === id ? { ...card, title } : card)) })),
        () => cards.update.mutateAsync({ id, title }),
        "Could not save the card",
        rollback,
      ).finally(() => settleCard(id));
    },
    // Saves a feature's board-wide settings, e.g. the board's labels
    setFeatureSettings: async <K extends CardFeatureWithSettings>(feature: K, value: CardFeatureSettings<K>) => {
      const key = { id: boardId };
      const previous = utils.boards.byId.getData(key);
      if (previous) {
        utils.boards.byId.setData(key, { ...previous, featureSettings: { ...previous.featureSettings, [feature]: value } });
      }
      try {
        await setFeatureSettings.mutateAsync({ boardId, feature, value });
      } catch (error) {
        if (previous) utils.boards.byId.setData(key, previous);
        toast.error(getErrorMessage(error, "Could not save the board's settings"));
      } finally {
        void utils.boards.byId.invalidate(key);
      }
    },
    setCardDone: (id: string, done: boolean) => {
      const rollback = patchOpenCard(id, () => ({ done }));
      return run(
        (data) => mapLists(data, (list) => ({ ...list, cards: list.cards.map((card: CardData) => (card.id === id ? { ...card, done } : card)) })),
        () => cards.setDone.mutateAsync({ id, done }),
        "Could not update the card",
        rollback,
      ).finally(() => settleCard(id));
    },
    // Saves one feature on a card (null removes it); see the card feature registry
    setCardFeature: <K extends CardFeatureKey>(id: string, feature: K, value: CardFeatureValue<K> | null) => {
      const rollback = patchOpenCard(id, (card) => ({ features: withFeature(card.features, feature, value) }));
      // The card's front gets this feature's new badge, computed the same way the server does
      const faceOf = CARD_FEATURES[feature].face as ((value: unknown) => unknown) | undefined;
      const face = value === null || !faceOf ? null : faceOf(value);
      return run(
        (data) =>
          mapLists(data, (list) => ({
            ...list,
            cards: list.cards.map((card: CardData) => {
              if (card.id !== id) return card;
              const faces = { ...card.faces } as Record<string, unknown>;
              if (face === null || face === undefined) delete faces[feature];
              else faces[feature] = face;
              return { ...card, faces: faces as CardData["faces"] };
            }),
          })),
        () => cards.setFeature.mutateAsync({ id, feature, value }),
        "Could not save the card",
        rollback,
      ).finally(() => settleCard(id));
    },
    moveCard: (id: string, listId: string, index: number, next: BoardContent) =>
      run(() => next, () => cards.move.mutateAsync({ id, listId, index }), "Could not move the card"),
    // Takes the card off the board, keeping everything on it
    archiveCard: async (id: string) => {
      const archived = await run(
        (data) => mapLists(data, (list) => ({ ...list, cards: list.cards.filter((card) => card.id !== id) })),
        () => cards.archive.mutateAsync({ id }),
        "Could not archive the card",
      );
      if (archived) toast.success("Card archived", { action: { label: "Undo", onClick: () => void restoreCard(id) } });
      settleCard(id);
    },
    restoreCard,
    // Deletes a card for good, whether it's on the board or in the archive
    deleteCard: (id: string) => {
      // A failed delete refetches the archive, which brings the card back
      utils.boards.archivedCards.setData({ id: boardId }, (current) => current?.filter((card) => card.id !== id));
      return run(
        (data) => mapLists(data, (list) => ({ ...list, cards: list.cards.filter((card) => card.id !== id) })),
        () => cards.delete.mutateAsync({ id }),
        "Could not delete the card",
      );
    },
  };
}

// ---- Live updates ------------------------------------------------------------------------------------

function useLiveBoard(boardId: string, onContentChange: () => void, refreshContent: () => void): Live {
  const utils = trpc.useUtils();
  const started = useRef(false);

  const subscription = trpc.boards.events.useSubscription(
    { boardId },
    {
      onStarted: () => {
        // After a reconnect, catch up on whatever happened while the connection was down
        if (started.current) {
          refreshContent();
          void utils.boards.byId.invalidate({ id: boardId });
        }
        started.current = true;
      },
      onData: (event: BoardEvent) => {
        if (event.clientId === clientId) {
          return;
        }
        if (event.kind === "content") {
          onContentChange();
        } else {
          void utils.boards.byId.invalidate({ id: boardId });
          void utils.boards.list.invalidate();
        }
      },
      onComplete: () => {
        // The server ends the stream when we lose access; the board query then shows "not found"
        void utils.boards.byId.invalidate({ id: boardId });
      },
    },
  );

  if (subscription.status === "pending") return "live";
  if (subscription.status === "error") return "offline";
  return "connecting";
}

export function BoardContentProvider({
  boardId,
  canEdit,
  children,
}: {
  boardId: string;
  canEdit: boolean;
  children: React.ReactNode;
}) {
  const { run, refresh, onRemoteChange } = useSync(boardId);
  const actions = useActions(boardId, run);
  const live = useLiveBoard(boardId, onRemoteChange, refresh);

  // The open card lives in state; the URL (?card=…) only mirrors it, so a card can be linked to and a
  // shared link opens it. The URL is written without a navigation, so nothing reloads
  const [openCardId, setOpenCardId] = useState<string | null>(useSearchParams().get("card"));
  const setCard = useCallback((cardId: string | null) => {
    setOpenCardId(cardId);
    const url = new URL(window.location.href);
    if (cardId) url.searchParams.set("card", cardId);
    else url.searchParams.delete("card");
    window.history.replaceState(null, "", url);
  }, []);
  const openCard = useCallback((cardId: string) => setCard(cardId), [setCard]);
  const closeCard = useCallback(() => setCard(null), [setCard]);

  const [settingsFeature, setSettingsFeature] = useState<CardFeatureWithSettings | true | null>(null);
  const openFeatureSettings = useCallback((feature?: CardFeatureWithSettings) => setSettingsFeature(feature ?? true), []);
  const closeFeatureSettings = useCallback(() => setSettingsFeature(null), []);

  return (
    <BoardContentContext.Provider
      value={{ boardId, canEdit, live, actions, openCardId, openCard, closeCard, settingsFeature, openFeatureSettings, closeFeatureSettings }}
    >
      {children}
    </BoardContentContext.Provider>
  );
}
