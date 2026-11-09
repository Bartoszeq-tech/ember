import type { FastifyBaseLogger } from "fastify";
import type { UploadPurpose } from "@anymatch/contracts";
import { AssetModel } from "@anymatch/db";
import { InvalidOperationError } from "../errors.js";
import { storage } from "../storage/index.js";

export type AssetRef = { _id: unknown; key: string };

export const assetUrl = (asset: AssetRef | null | undefined) => (asset ? storage.url(asset.key) : null);

type Logger = Pick<FastifyBaseLogger, "error">;

export async function claimAsset(
  id: string,
  { purpose, targetId, userId }: { purpose: UploadPurpose; targetId: string; userId: string },
) {
  const asset = await AssetModel.findOneAndUpdate(
    { _id: id, purpose, target: targetId, uploadedBy: userId, attachedAt: null },
    { attachedAt: new Date() },
    { new: true },
  ).lean();
  if (!asset) {
    throw new InvalidOperationError("This upload has expired or can't be used here. Upload the image again.");
  }
  return asset;
}

export async function releaseAssets(ids: unknown[]) {
  if (ids.length) {
    await AssetModel.updateMany({ _id: { $in: ids } }, { attachedAt: null });
  }
}

export async function deleteAssets(ids: unknown[], log: Logger = console) {
  if (!ids.length) {
    return 0;
  }
  const assets = await AssetModel.find({ _id: { $in: ids }, attachedAt: null }, "key").lean();
  let deleted = 0;
  for (const asset of assets) {
    try {
      await storage.delete(asset.key);
      await AssetModel.deleteOne({ _id: asset._id, attachedAt: null });
      deleted++;
    } catch (error) {
      log.error({ err: error, key: asset.key }, "Failed to delete stored asset");
    }
  }
  return deleted;
}
