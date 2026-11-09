import type { FastifyBaseLogger } from "fastify";
import { AssetModel } from "@anymatch/db";
import { shutdownSignal } from "../lifecycle.js";
import { deleteAssets } from "./assets.js";

const GRACE_PERIOD_MS = 24 * 60 * 60 * 1000;
const SWEEP_INTERVAL_MS = 60 * 60 * 1000;
const FIRST_SWEEP_DELAY_MS = 60 * 1000;
const BATCH_SIZE = 100;

export async function sweepUnattachedAssets(log: FastifyBaseLogger) {
  const cutoff = new Date(Date.now() - GRACE_PERIOD_MS);
  let total = 0;
  while (!shutdownSignal.aborted) {
    const ids = await AssetModel.find({ attachedAt: null, createdAt: { $lt: cutoff } }, "_id")
      .limit(BATCH_SIZE)
      .lean()
      .then((assets) => assets.map((asset) => asset._id));
    const deleted = await deleteAssets(ids, log);
    total += deleted;
    if (ids.length < BATCH_SIZE || deleted === 0) {
      break;
    }
  }
  if (total) {
    log.info({ deleted: total }, "Swept unattached uploads");
  }
}

export function startAssetSweeper(log: FastifyBaseLogger) {
  const run = () => sweepUnattachedAssets(log).catch((err) => log.error({ err }, "Upload sweep failed"));
  const first = setTimeout(run, FIRST_SWEEP_DELAY_MS);
  const interval = setInterval(run, SWEEP_INTERVAL_MS);
  first.unref();
  interval.unref();
  shutdownSignal.addEventListener("abort", () => {
    clearTimeout(first);
    clearInterval(interval);
  });
}
