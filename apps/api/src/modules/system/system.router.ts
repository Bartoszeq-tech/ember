import { performance, type EventLoopUtilization } from "node:perf_hooks";
import { setTimeout as sleep } from "node:timers/promises";
import { TRPCError } from "@trpc/server";
import { shutdownSignal } from "../../core/lifecycle.js";
import { router } from "../../core/trpc/init.js";
import { protectedProcedure } from "../../core/trpc/procedures.js";

const INTERVAL_MS = 1000;

let subscribers = 0;

function snapshot(elu: EventLoopUtilization) {
  const memory = process.memoryUsage();
  return {
    serverTime: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    rssBytes: memory.rss,
    heapUsedBytes: memory.heapUsed,
    eventLoopUtilization: Math.round(elu.utilization * 1000) / 10,
    subscribers,
  };
}

export const systemRouter = router({
  live: protectedProcedure
    .meta({ audit: false })
    .subscription(async function* ({ signal }) {
      const stop = AbortSignal.any([shutdownSignal, ...(signal ? [signal] : [])]);
      let lastElu: EventLoopUtilization | undefined;
      subscribers++;
      try {
        while (!stop.aborted) {
          const elu = performance.eventLoopUtilization();
          yield snapshot(lastElu ? performance.eventLoopUtilization(elu, lastElu) : elu);
          lastElu = elu;
          await sleep(INTERVAL_MS, undefined, { signal: stop }).catch(() => {});
        }
        if (shutdownSignal.aborted) {
          throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Server is shutting down" });
        }
      } finally {
        subscribers--;
      }
    }),
});
