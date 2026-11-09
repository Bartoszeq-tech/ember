import { EventEmitter, on } from "node:events";
import { performance } from "node:perf_hooks";
import { TRPCError } from "@trpc/server";
import { mongoClient } from "../../core/db/client.js";
import { shutdownSignal } from "../../core/lifecycle.js";
import { router } from "../../core/trpc/init.js";
import { permissionProcedure } from "../../core/trpc/procedures.js";

const INTERVAL_MS = 1000;
const DB_PING_EVERY = 5;

type Sample = {
  serverTime: string;
  uptimeSeconds: number;
  // Share of one core, like top; Node runs JavaScript on a single thread, so 100% means the API is saturated
  cpuPercent: number;
  rssBytes: number;
  dbLatencyMs: number | null;
};


// One sampler shared by every subscriber, running only while someone is watching
const samples = new EventEmitter().setMaxListeners(0);
let subscribers = 0;
let timer: NodeJS.Timeout | undefined;
let ticks = 0;
let lastCpu: NodeJS.CpuUsage;
let lastCpuAt: number;
let dbLatencyMs: number | null = null;
let pinging = false;
let latest: Sample | undefined;

function pingDb() {
  if (pinging) {
    return;
  }
  pinging = true;
  const started = performance.now();
  mongoClient
    .db()
    .admin()
    .ping()
    .then(
      () => (dbLatencyMs = Math.round((performance.now() - started) * 10) / 10),
      () => (dbLatencyMs = null),
    )
    .finally(() => (pinging = false));
}

function tick() {
  if (++ticks % DB_PING_EVERY === 0) {
    pingDb();
  }
  const cpu = process.cpuUsage();
  const now = performance.now();
  const usedMicros = cpu.user - lastCpu.user + (cpu.system - lastCpu.system);
  const elapsedMicros = (now - lastCpuAt) * 1000;
  lastCpu = cpu;
  lastCpuAt = now;

  latest = {
    serverTime: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    cpuPercent: Math.round((usedMicros / elapsedMicros) * 1000) / 10,
    rssBytes: process.memoryUsage.rss(),
    dbLatencyMs,
  };
  samples.emit("sample", latest);
}

function startSampler() {
  if (!timer) {
    ticks = 0;
    // Baseline now, so the first sample covers one interval instead of everything since the process started
    lastCpu = process.cpuUsage();
    lastCpuAt = performance.now();
    pingDb();
    timer = setInterval(tick, INTERVAL_MS);
    timer.unref();
  }
}

function stopSampler() {
  clearInterval(timer);
  timer = undefined;
  latest = undefined;
}

shutdownSignal.addEventListener("abort", stopSampler);

export const systemRouter = router({
  live: permissionProcedure("instance.settings.manage")
    .meta({ audit: false })
    .subscription(async function* ({ signal }) {
      const stop = AbortSignal.any([shutdownSignal, ...(signal ? [signal] : [])]);
      subscribers++;
      startSampler();
      try {
        if (latest) {
          yield latest;
        }
        for await (const [sample] of on(samples, "sample", { signal: stop })) {
          yield sample as Sample;
        }
      } catch (error) {
        if (!stop.aborted) {
          throw error;
        }
      } finally {
        if (--subscribers === 0) {
          stopSampler();
        }
      }
      if (shutdownSignal.aborted) {
        throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Server is shutting down" });
      }
    }),
});
