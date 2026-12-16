import { EventEmitter, on } from "node:events";
import { Redis } from "ioredis";
import { env } from "../config/env.js";

/**
 * Fan-out of live events to subscribers. With REDIS_URL set, events go through Redis pub/sub, so every API
 * instance's subscribers receive them; without it, they stay in this process (fine for a single instance).
 */
const local = new EventEmitter().setMaxListeners(0);

type Logger = { error: (obj: unknown, msg?: string) => void };
let log: Logger = console;

const publisher = env.REDIS_URL ? new Redis(env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 2 }) : null;
const subscriber = publisher?.duplicate() ?? null;
// How many local listeners each Redis channel has, so the channel is dropped when the last one leaves
const channels = new Map<string, number>();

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

// Yields every event sent to the channel until the signal aborts
export async function* listen<T>(channel: string, signal: AbortSignal): AsyncGenerator<T> {
  if (subscriber) {
    const count = channels.get(channel) ?? 0;
    channels.set(channel, count + 1);
    if (count === 0) {
      await subscriber.subscribe(channel);
    }
  }
  try {
    for await (const [payload] of on(local, channel, { signal })) {
      yield payload as T;
    }
  } finally {
    if (subscriber) {
      const count = (channels.get(channel) ?? 1) - 1;
      if (count === 0) {
        channels.delete(channel);
        subscriber.unsubscribe(channel).catch(() => {});
      } else {
        channels.set(channel, count);
      }
    }
  }
}

export async function closeRealtime() {
  await Promise.all([publisher?.quit().catch(() => {}), subscriber?.quit().catch(() => {})]);
}
