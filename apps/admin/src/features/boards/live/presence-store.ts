import { sameValue, type BoardPresence } from "@ember/contracts";

// How often a tab repeats where it is. Browsers slow timers in background tabs down to one a minute, so others
// are only forgotten well after that; closing the board tells everyone right away
export const HEARTBEAT_MS = 25_000;
const FORGET_AFTER_MS = 90_000;
// After a reconnect everyone is asked to report again; whoever doesn't has left while we were away
const REPORT_WITHIN_MS = 5_000;
const FLASH_MS = 2_000;

const NOBODY: BoardPresence[] = [];

/**
 * Who else has the board open, which card they're on and what they're editing, plus the cards others just changed.
 * Kept outside React state, so someone opening a card redraws that card's avatars and not the whole board.
 */
export class PresenceStore {
  private seen = new Map<string, { presence: BoardPresence; expires: number }>();
  private listeners = new Set<() => void>();
  private all: BoardPresence[] = NOBODY;
  private byCard = new Map<string, BoardPresence[]>();
  private flashes = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(private readonly ownClientId: string) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  // Every other tab, including this person's own
  everyone = () => this.all;
  onCard = (cardId: string) => this.byCard.get(cardId) ?? NOBODY;
  justChanged = (cardId: string) => this.flashes.has(cardId);

  update(presence: BoardPresence) {
    if (presence.clientId === this.ownClientId) return;
    const key = keyOf(presence.user.id, presence.clientId);
    const known = this.seen.get(key)?.presence;
    const same = known !== undefined && sameValue(known, presence);
    this.seen.set(key, { presence: same ? known : presence, expires: Date.now() + FORGET_AFTER_MS });
    if (!same) this.rebuild();
  }

  remove(userId: string, clientId: string) {
    if (this.seen.delete(keyOf(userId, clientId))) this.rebuild();
  }

  expectReports() {
    const deadline = Date.now() + REPORT_WITHIN_MS;
    for (const entry of this.seen.values()) entry.expires = Math.min(entry.expires, deadline);
  }

  forgetExpired() {
    const now = Date.now();
    const before = this.seen.size;
    for (const [key, entry] of this.seen) if (entry.expires < now) this.seen.delete(key);
    if (this.seen.size !== before) this.rebuild();
  }

  // Marks a card someone else just changed for a moment
  flash(cardId: string) {
    clearTimeout(this.flashes.get(cardId));
    this.flashes.set(
      cardId,
      setTimeout(() => {
        this.flashes.delete(cardId);
        this.emit();
      }, FLASH_MS),
    );
    this.emit();
  }

  private rebuild() {
    this.all = [...this.seen.values()].map((entry) => entry.presence);
    const next = new Map<string, BoardPresence[]>();
    for (const presence of this.all) {
      if (presence.cardId) next.set(presence.cardId, [...(next.get(presence.cardId) ?? []), presence]);
    }
    // Cards whose people didn't change keep their list, so they aren't redrawn
    for (const [cardId, people] of next) {
      const previous = this.byCard.get(cardId);
      if (previous && previous.length === people.length && previous.every((person, index) => person === people[index])) next.set(cardId, previous);
    }
    this.byCard = next;
    this.emit();
  }

  private emit() {
    for (const listener of this.listeners) listener();
  }
}

const keyOf = (userId: string, clientId: string) => `${userId}/${clientId}`;
