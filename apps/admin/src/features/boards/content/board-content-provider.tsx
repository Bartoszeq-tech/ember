"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CARD_FEATURES,
  type CardFeatureSettings,
  type CardFeatureWithSettings,
  type CardFeatureKey,
  type CardFeatures,
  type CardFeatureValue,
} from "@ember/contracts";
import { toast } from "sonner";
import { getErrorMessage, hasErrorCode } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { BoardContent, CardComment, CardData, ListData, RouterOutputs, SectionData } from "@/trpc/types";
import { copyText, type Conflict } from "../live/conflict-dialog";
import { LiveProvider, useLiveBoard, type LiveState } from "../live/live-provider";

type BoardContentContextValue = {
  boardId: string;
  meId: string;
  canEdit: boolean;
  live: LiveState;
  actions: ReturnType<typeof useActions>;
  // The card whose window is open (kept in the URL as ?card=…, so it can be linked to)
  openCardId: string | null;
  openCard: (cardId: string) => void;
  closeCard: () => void;
  // The board's "Labels & fields" window, optionally on one feature's tab
  settingsFeature: CardFeatureWithSettings | true | null;
  openFeatureSettings: (feature?: CardFeatureWithSettings) => void;
  closeFeatureSettings: () => void;
  // Text someone else saved while this person was editing it, waiting for them to pick a version
  conflict: Conflict | null;
  resolveConflict: (keep: "mine" | "theirs") => void;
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

// How a card's comments are loaded, and so where they are in the cache
export const commentsInput = (cardId: string) => ({ cardId, limit: 20 });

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

type CardDetail = RouterOutputs["cards"]["byId"];

type RunOptions = {
  // Also shows the change in this card's window. May run twice, so it must only set values
  card?: { id: string; patch: (card: CardDetail) => Partial<CardDetail> };
  // Undoes optimistic changes made outside the board and card caches
  rollback?: () => void;
  // Handles an error itself; return false to show the usual message
  onError?: (error: unknown) => boolean;
};

/**
 * Every change is applied to the cached board right away, then sent. Changes are sent one after another, so they
 * arrive in the order they were made. Once this tab has none in flight, everything they or other people touched
 * is refetched, so created items get their real ids and concurrent edits by others show up. Live events never
 * refetch while own changes are pending, so a half-saved drag can't jump back; they are remembered until then.
 */
function useSync(boardId: string) {
  const utils = trpc.useUtils();
  const inFlight = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const key = useMemo(() => ({ id: boardId }), [boardId]);
  // What to refetch besides the board's content
  const outdated = useRef({ board: false, allCards: false, cards: new Set<string>() });

  const refresh = useCallback(() => {
    if (inFlight.current > 0) return;
    const { board, allCards, cards } = outdated.current;
    outdated.current = { board: false, allCards: false, cards: new Set() };
    void utils.boards.archivedCards.invalidate(key);
    void utils.boards.content.invalidate(key);
    if (allCards) void utils.cards.byId.invalidate();
    else for (const id of cards) void utils.cards.byId.invalidate({ id });
    // Only the open card's history and comments are loaded, and any change may have added to it
    void utils.cards.activity.invalidate();
    void utils.activity.list.invalidate();
    void utils.comments.list.invalidate();
    if (board) {
      void utils.boards.byId.invalidate(key);
      void utils.boards.list.invalidate();
      void utils.boards.others.invalidate();
    }
  }, [utils, key]);

  const run = useCallback(
    async <T,>(
      apply: ((data: BoardContent) => BoardContent) | null,
      send: () => Promise<T>,
      failure: string,
      { card, rollback, onError }: RunOptions = {},
    ) => {
      inFlight.current++;
      const previous = utils.boards.content.getData(key);
      const previousCard = card && utils.cards.byId.getData({ id: card.id });
      const patchCard = () => {
        if (card && previousCard) utils.cards.byId.setData({ id: card.id }, (current) => current && { ...current, ...card.patch(current) });
      };
      // Takes its place in line before anything async, so the order is the order of the calls
      const applied = (async () => {
        patchCard();
        if (card && previousCard) {
          outdated.current.cards.add(card.id);
          // A refetch that was already on its way would bring back the old value; cancelling it undoes the patch
          await utils.cards.byId.cancel({ id: card.id });
          patchCard();
        }
        if (apply && previous) {
          await utils.boards.content.cancel(key);
          utils.boards.content.setData(key, (current) => (current ? apply(current) : current));
        }
      })();
      const sent = Promise.all([applied, queue.current]).then(send);
      queue.current = sent.catch(() => {});
      try {
        return await sent;
      } catch (error) {
        if (previous) utils.boards.content.setData(key, previous);
        if (card && previousCard) utils.cards.byId.setData({ id: card.id }, previousCard);
        rollback?.();
        if (!onError?.(error)) toast.error(getErrorMessage(error, failure));
        return undefined;
      } finally {
        inFlight.current--;
        refresh();
      }
    },
    [utils, key, refresh],
  );

  const onContentChange = useCallback(() => {
    // Any card can be affected, e.g. by a link from the one that changed
    outdated.current.allCards = true;
    refresh();
  }, [refresh]);

  const onBoardChange = useCallback(() => {
    outdated.current.board = true;
    refresh();
  }, [refresh]);

  const onReady = useCallback(async () => {
    outdated.current.board = true;
    outdated.current.allCards = true;
    // A first load still on its way may have read the board just before events started; it has to start over
    if (!utils.boards.content.getData(key)) await utils.boards.content.cancel(key);
    refresh();
  }, [utils, key, refresh]);

  return { run, outdated, onContentChange, onBoardChange, onReady };
}

// The item an item was placed after: null at the start, undefined when that one isn't saved yet
function placedAfter(items: { id: string }[] | undefined, index: number) {
  if (index === 0) return null;
  const id = items?.[index - 1]?.id;
  return id && !isTemp(id) ? id : undefined;
}

function useActions(boardId: string, { run, outdated }: Pick<ReturnType<typeof useSync>, "run" | "outdated">, onConflict: (conflict: Conflict) => void) {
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

  const comments = {
    create: trpc.comments.create.useMutation(),
    update: trpc.comments.update.useMutation(),
    delete: trpc.comments.delete.useMutation(),
  };

  // Changes the loaded comments of a card. A failed change is undone by the refetch that follows every change
  async function patchComments(cardId: string, patch: (items: CardComment[]) => CardComment[]) {
    const key = commentsInput(cardId);
    await utils.comments.list.cancel(key);
    utils.comments.list.setInfiniteData(key, (data) => data && { ...data, pages: data.pages.map((page) => ({ ...page, items: patch(page.items) })) });
  }
  const addToCommentCount = (cardId: string, change: number) => (data: BoardContent) =>
    mapLists(data, (list) => ({
      ...list,
      cards: list.cards.map((card: CardData) => (card.id === cardId ? { ...card, comments: Math.max(0, card.comments + change) } : card)),
    }));

  const setFeatureSettings = trpc.boards.setFeatureSettings.useMutation();

  // Text that lost a race is put next to the saved one, for the author to choose
  async function reportConflict(cardId: string, field: Conflict["field"], mine: string | null) {
    try {
      const card = await utils.client.cards.byId.query({ id: cardId });
      onConflict({ cardId, field, mine, theirs: field === "title" ? card.title : (card.features.description ?? null) });
    } catch (error) {
      reportLostText(error, mine);
    }
  }
  // Text that can't be saved, e.g. because the card was deleted meanwhile, can at least be copied
  function reportLostText(error: unknown, text: string | null, failure = "Could not save the card") {
    toast.error(getErrorMessage(error, failure), {
      ...(text && { duration: 30_000, action: { label: "Copy my text", onClick: () => void copyText(text) } }),
    });
  }

  const restoreCard = async (id: string) => {
    outdated.current.cards.add(id);
    const restored = await run(null, () => cards.restore.mutateAsync({ id }), "Could not restore the card");
    if (restored) toast.success(`Restored to “${restored.list}”`);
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
      run(() => next, () => sections.move.mutateAsync({ id, index, after: placedAfter(next.sections, index) }), "Could not move the section"),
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
      run(() => next, () => lists.move.mutateAsync({ id, sectionId, index, after: placedAfter(next.sections.find((section) => section.id === sectionId)?.lists, index) }), "Could not move the list"),
    deleteList: (id: string) =>
      run(
        (data) => mapSections(data, (section) => ({ ...section, lists: section.lists.filter((list) => list.id !== id) })),
        () => lists.delete.mutateAsync({ id }),
        "Could not delete the list",
      ),

    createCard: (listId: string, title: string) =>
      run(
        (data) => mapLists(data, (list) => (list.id === listId ? { ...list, cards: [...list.cards, { id: tempId(), title, done: false, comments: 0, faces: {} }] } : list)),
        () => cards.create.mutateAsync({ listId, title }),
        "Could not add the card",
      ),
    // `base` is the title the editor started from
    updateCard: (id: string, title: string, base: string) =>
      run(
        (data) => mapLists(data, (list) => ({ ...list, cards: list.cards.map((card: CardData) => (card.id === id ? { ...card, title } : card)) })),
        () => cards.update.mutateAsync({ id, title, base }),
        "Could not save the card",
        {
          card: { id, patch: () => ({ title }) },
          onError: (error) => {
            if (!hasErrorCode(error, "CONFLICT")) return false;
            void reportConflict(id, "title", title);
            return true;
          },
        },
      ),
    // Saves a feature's board-wide settings, e.g. the board's labels. `base` is what they were before the change
    setFeatureSettings: async <K extends CardFeatureWithSettings>(feature: K, value: CardFeatureSettings<K>, base: CardFeatureSettings<K>) => {
      const key = { id: boardId };
      const show = (settings: CardFeatureSettings<K>) =>
        utils.boards.byId.setData(key, (current) => current && { ...current, featureSettings: { ...current.featureSettings, [feature]: settings } });
      outdated.current.board = true;
      show(value);
      const saved = run(null, () => setFeatureSettings.mutateAsync({ boardId, feature, value, base }), "Could not save the board's settings", {
        rollback: () => show(base),
      });
      // As in `run`: a refetch already on its way would bring the old settings back
      await utils.boards.byId.cancel(key);
      show(value);
      await saved;
    },
    setCardDone: (id: string, done: boolean) =>
      run(
        (data) => mapLists(data, (list) => ({ ...list, cards: list.cards.map((card: CardData) => (card.id === id ? { ...card, done } : card)) })),
        () => cards.setDone.mutateAsync({ id, done }),
        "Could not update the card",
        { card: { id, patch: () => ({ done }) } },
      ),
    /**
     * Saves one feature on a card (null removes it); see the card feature registry. `base` is the value the change
     * was made to: the server applies only the difference, so what others changed meanwhile stays.
     */
    setCardFeature: <K extends CardFeatureKey>(id: string, feature: K, value: CardFeatureValue<K> | null, base: CardFeatureValue<K> | null) => {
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
        () => cards.setFeature.mutateAsync({ id, feature, value, base }),
        "Could not save the card",
        {
          card: { id, patch: (card) => ({ features: withFeature(card.features, feature, value) }) },
          onError: (error) => {
            if (feature !== "description") return false;
            if (hasErrorCode(error, "CONFLICT")) void reportConflict(id, "description", value as string | null);
            else reportLostText(error, value as string | null);
            return true;
          },
        },
      );
    },
    // Resolves to undefined when it couldn't be sent
    addComment: (cardId: string, text: string) =>
      run(
        addToCommentCount(cardId, 1),
        async () => {
          const comment = await comments.create.mutateAsync({ cardId, text });
          const key = commentsInput(cardId);
          await utils.comments.list.cancel(key);
          utils.comments.list.setInfiniteData(key, (data) => {
            const [first, ...rest] = data?.pages ?? [];
            return data && first && { ...data, pages: [{ ...first, items: [comment, ...first.items.filter((item) => item.id !== comment.id)] }, ...rest] };
          });
          return comment;
        },
        "Could not add the comment",
      ),
    editComment: async (cardId: string, id: string, text: string) => {
      await patchComments(cardId, (items) => items.map((item) => (item.id === id ? { ...item, text } : item)));
      await run(null, () => comments.update.mutateAsync({ id, text }), "Could not save the comment", {
        onError: (error) => {
          reportLostText(error, text, "Could not save the comment");
          return true;
        },
      });
    },
    deleteComment: async (cardId: string, id: string) => {
      await patchComments(cardId, (items) => items.filter((item) => item.id !== id));
      await run(addToCommentCount(cardId, -1), () => comments.delete.mutateAsync({ id }), "Could not delete the comment");
    },
    moveCard: (id: string, listId: string, index: number, next: BoardContent) =>
      run(() => next, () => cards.move.mutateAsync({ id, listId, index, after: placedAfter(findList(next, listId)?.list.cards, index) }), "Could not move the card"),
    // Takes the card off the board, keeping everything on it
    archiveCard: async (id: string) => {
      outdated.current.cards.add(id);
      const archived = await run(
        (data) => mapLists(data, (list) => ({ ...list, cards: list.cards.filter((card) => card.id !== id) })),
        () => cards.archive.mutateAsync({ id }),
        "Could not archive the card",
      );
      if (archived) toast.success("Card archived", { action: { label: "Undo", onClick: () => void restoreCard(id) } });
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

export function BoardContentProvider({
  boardId,
  meId,
  canEdit,
  children,
}: {
  boardId: string;
  meId: string;
  canEdit: boolean;
  children: React.ReactNode;
}) {
  // Usually one at most; more wait their turn
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const { run, outdated, onContentChange, onBoardChange, onReady } = useSync(boardId);
  const actions = useActions(boardId, { run, outdated }, (next) => setConflicts((current) => [...current, next]));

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

  const { live, context } = useLiveBoard({ boardId, meId, openCardId, canEdit, onContentChange, onBoardChange, onReady: () => void onReady() });

  const conflict = conflicts[0] ?? null;
  function resolveConflict(keep: "mine" | "theirs") {
    setConflicts((current) => current.slice(1));
    if (!conflict || keep === "theirs") return;
    const { cardId, field, mine, theirs } = conflict;
    if (field === "description") void actions.setCardFeature(cardId, field, mine, theirs);
    else if (mine !== null) void actions.updateCard(cardId, mine, theirs ?? "");
  }

  const [settingsFeature, setSettingsFeature] = useState<CardFeatureWithSettings | true | null>(null);
  const openFeatureSettings = useCallback((feature?: CardFeatureWithSettings) => setSettingsFeature(feature ?? true), []);
  const closeFeatureSettings = useCallback(() => setSettingsFeature(null), []);

  return (
    <BoardContentContext.Provider
      value={{ boardId, meId, canEdit, live, actions, openCardId, openCard, closeCard, settingsFeature, openFeatureSettings, closeFeatureSettings, conflict, resolveConflict }}
    >
      <LiveProvider value={context}>{children}</LiveProvider>
    </BoardContentContext.Provider>
  );
}
