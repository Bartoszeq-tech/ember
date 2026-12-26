import { EventEmitter, on } from "node:events";
import { Redis } from "ioredis";
import { env } from "../config/env.js";

/**
 * Fan-out of live events to subscribers. With REDIS_URL set, events go through Redis pub/sub, so every API
 * instance's subscribers receive them; without it, they stay in this process (fine for a single instance).
 */
const local = new EventEmitter().setMaxListeners(0);

type Logger = Record<"info" | "error", (obj: unknown, msg?: string) => void>;
let log: Logger = console;

const publisher = env.REDIS_URL ? new Redis(env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 2 }) : null;
const subscriber = publisher?.duplicate() ?? null;
type Channel = { listeners: number; ready: Promise<unknown>; resync: unknown };
// Redis channels this process listens to, dropped when their last local listener leaves
const channels = new Map<string, Channel>();

subscriber?.on("message", (channel: string, message: string) => {
  try {
    local.emit(channel, JSON.parse(message));
  } catch (error) {
    log.error({ err: error, channel }, "Dropped a malformed realtime message");
  }
});
for (const client of [publisher, subscriber]) {
  client?.on("error", (error) => log.error({ err: error }, "Realtime Redis connection error"));
}

// Redis doesn't replay what was sent while the connection was down, so listeners are told to catch up
subscriber?.on("ready", () => {
  log.info({ channels: channels.size }, "Realtime Redis connected");
  for (const [name, channel] of channels) {
    local.emit(name, channel.resync);
  }
});

export function setRealtimeLogger(logger: Logger) {
  log = logger;
}

/**
 * Sends an event to a channel. Never throws: a failed broadcast only means viewers refresh a little later,
 * so it must not fail the change that triggered it.
 */
export function publish(channel: string, payload: unknown) {
  if (!publisher) {
    local.emit(channel, payload);
    return;
  }
  publisher.publish(channel, JSON.stringify(payload)).catch((error) => {
    log.error({ err: error, channel }, "Could not publish a realtime event");
  });
}

async function join(name: string, resync: unknown) {
  if (!subscriber) return;
  const channel = channels.get(name) ?? { listeners: 0, ready: subscriber.subscribe(name), resync };
  channel.listeners++;
  channels.set(name, channel);
  // Everyone waits for the subscription, not only the listener that started it
  await channel.ready;
}

function leave(name: string) {
  const channel = channels.get(name);
  if (!subscriber || !channel) return;
  if (--channel.listeners === 0) {
    channels.delete(name);
    subscriber.unsubscribe(name).catch(() => {});
  }
}

/**
 * Yields every event sent to the channel until the signal aborts. The first thing it yields is `resync`, once
 * it's certain that no later event can be missed: whatever the listener loaded before that may be outdated.
 * It's yielded again whenever events may have been lost.
 */
export async function* listen<T>(channel: string, signal: AbortSignal, resync: T): AsyncGenerator<T> {
  // Buffers from here on, so nothing slips through while the subscription starts or the consumer is busy
  const events = on(local, channel, { signal });
  try {
    await join(channel, resync);
    yield resync;
    for await (const [payload] of events) {
      yield payload as T;
    }
  } finally {
    leave(channel);
    await events.return?.();
  }
}

export async function closeRealtime() {
  await Promise.all([publisher?.quit().catch(() => {}), subscriber?.quit().catch(() => {})]);
}
