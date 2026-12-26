import { initTRPC } from "@trpc/server";
import type { Context } from "./context.js";

export type Meta = {
  audit?: false;
};

/**
 * Live streams send a ping when they're quiet. Proxies cut idle connections (the admin's after 30 seconds), and
 * without pings neither side notices when a laptop sleeps or a network changes; the client reconnects when they stop.
 */
const PING_INTERVAL_MS = 10_000;

export const t = initTRPC
  .context<Context>()
  .meta<Meta>()
  .create({
    sse: {
      ping: { enabled: true, intervalMs: PING_INTERVAL_MS },
      client: { reconnectAfterInactivityMs: PING_INTERVAL_MS * 2.5 },
    },
  });

export const router = t.router;
