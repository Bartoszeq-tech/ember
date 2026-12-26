"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { objectIdPattern, type BoardEvent, type BoardPresence } from "@ember/contracts";
import { clientId } from "@/trpc/client-id";
import { trpc } from "@/trpc/client";
import { HEARTBEAT_MS, PresenceStore } from "./presence-store";

export type LiveState = "connecting" | "live" | "offline";

type LiveContextValue = {
  meId: string;
  openCardId: string | null;
  store: PresenceStore;
  // Says this tab started editing a target; call the result when it stops
  startEditing: (target: string) => () => void;
};

const LiveContext = createContext<LiveContextValue | null>(null);

function useLive() {
  const value = useContext(LiveContext);
  if (!value) {
    throw new Error("Live hooks must be used inside <LiveProvider>");
  }
  return value;
}

type LiveBoardOptions = {
  boardId: string;
  meId: string;
  openCardId: string | null;
  canEdit: boolean;
  onContentChange: () => void;
  onBoardChange: () => void;
  // Events flow from now on, so everything loaded before may be outdated
  onReady: () => void;
};

/** The board's live stream: passes changes on, and keeps this tab's and everyone else's presence up to date. */
export function useLiveBoard({ boardId, meId, openCardId, canEdit, onContentChange, onBoardChange, onReady }: LiveBoardOptions) {
  const { client } = trpc.useUtils();
  const [store] = useState(() => new PresenceStore(clientId));
  const connected = useRef(false);

  // What this tab is editing; an editor opened from another one goes on top
  const targets = useRef<{ target: string }[]>([]);
  const cardId = openCardId && objectIdPattern.test(openCardId) ? openCardId : null;
  const current = useRef({ cardId, canEdit });
  current.current = { cardId, canEdit };

  const announce = useCallback(
    (hello = false) => {
      if (!connected.current) return;
      const { cardId, canEdit } = current.current;
      const editing = canEdit ? (targets.current.at(-1)?.target ?? null) : null;
      // Presence is a nicety: when it can't be sent, the next heartbeat tries again
      client.boards.setPresence.mutate({ boardId, clientId, cardId, editing, hello }).catch(() => {});
    },
    [client, boardId],
  );

  // Moving from one field to the next is one change, not two
  const scheduled = useRef<ReturnType<typeof setTimeout>>(undefined);
  const announceSoon = useCallback(() => {
    clearTimeout(scheduled.current);
    scheduled.current = setTimeout(announce, 100);
  }, [announce]);

  useEffect(announceSoon, [announceSoon, cardId, canEdit]);
  useEffect(() => {
    const heartbeat = setInterval(announce, HEARTBEAT_MS);
    const sweep = setInterval(() => store.forgetExpired(), 2_000);
    return () => {
      clearInterval(heartbeat);
      clearInterval(sweep);
      clearTimeout(scheduled.current);
    };
  }, [announce, store]);

  const startEditing = useCallback(
    (target: string) => {
      const entry = { target };
      targets.current.push(entry);
      announceSoon();
      return () => {
        targets.current = targets.current.filter((other) => other !== entry);
        announceSoon();
      };
    },
    [announceSoon],
  );

  const subscription = trpc.boards.events.useSubscription(
    { boardId, clientId },
    {
      onData: (event: BoardEvent) => {
        switch (event.kind) {
          case "ready":
            connected.current = true;
            store.expectReports();
            announce(true);
            onReady();
            return;
          case "presence":
            store.update(event.presence);
            if (event.hello && event.presence.clientId !== clientId) announce();
            return;
          case "left":
            // Our own dropped connection was noticed only after we reconnected: we're still here
            if (event.clientId === clientId) announce();
            else store.remove(event.userId, event.clientId);
            return;
          case "content":
            if (event.clientId === clientId) return;
            if (event.cardId) store.flash(event.cardId);
            onContentChange();
            return;
          default:
            if (event.clientId !== clientId) onBoardChange();
        }
      },
      // The server ends the stream when we lose access; the board query then shows "not found"
      onComplete: onBoardChange,
    },
  );
  const live: LiveState = subscription.status === "pending" ? "live" : subscription.status === "error" ? "offline" : "connecting";

  const context = useMemo(() => ({ meId, openCardId, store, startEditing }), [meId, openCardId, store, startEditing]);
  return { live, context };
}

export function LiveProvider({ value, children }: { value: LiveContextValue; children: React.ReactNode }) {
  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}

// ---- Reading presence --------------------------------------------------------------------------------

const none = () => false;
const noPeople: BoardPresence[] = [];

// One entry per person, preferring the tab they're editing in; without yourself
function others(people: BoardPresence[], meId: string) {
  const byUser = new Map<string, BoardPresence>();
  for (const person of people) {
    if (person.user.id !== meId && !byUser.get(person.user.id)?.editing) byUser.set(person.user.id, person);
  }
  return [...byUser.values()];
}

// Everyone else looking at the board
export function useViewers() {
  const { store, meId } = useLive();
  const everyone = useSyncExternalStore(store.subscribe, store.everyone, () => noPeople);
  return useMemo(() => others(everyone, meId), [everyone, meId]);
}

// Everyone else who has a card open
export function useCardViewers(cardId: string) {
  const { store, meId } = useLive();
  const people = useSyncExternalStore(store.subscribe, () => store.onCard(cardId), () => noPeople);
  return useMemo(() => others(people, meId), [people, meId]);
}

export function useJustChanged(cardId: string) {
  const { store } = useLive();
  return useSyncExternalStore(store.subscribe, () => store.justChanged(cardId), none);
}

// Targets on the board itself rather than in the open card
const isBoardTarget = (target: string) => target.startsWith("list:") || target.startsWith("section:");

/**
 * Who else is editing a target ("title", "checklist:<item id>", "list:<id>", …). With `within`, also anything
 * inside it, e.g. any item for "checklist". Your own other tabs count too: they can get in your way just the same.
 */
export function useEditors(target: string, within = false) {
  const { store, meId, openCardId } = useLive();
  const everyone = useSyncExternalStore(store.subscribe, store.everyone, () => noPeople);
  const cardId = isBoardTarget(target) ? null : openCardId;
  const names = new Map<string, { id: string; name: string; image: string | null; me: boolean }>();
  for (const { user, cardId: theirCard, editing } of everyone) {
    if (!editing || theirCard !== cardId) continue;
    if (editing === target || (within && editing.startsWith(`${target}:`))) names.set(user.id, { ...user, me: user.id === meId });
  }
  return [...names.values()];
}

// Tells others you're editing a target for as long as it's given
export function useEditing(target: string | null | undefined) {
  const { startEditing } = useLive();
  useEffect(() => (target ? startEditing(target) : undefined), [target, startEditing]);
}
