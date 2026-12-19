import { randomUUID } from "node:crypto";
import { uploadPurposeSpec, type UploadPurpose } from "@ember/contracts";
import { AssetModel } from "@ember/db";
import { storage } from "../storage/index.js";
import { processImage } from "./image.js";

type StoreImageOptions = {
  purpose: UploadPurpose;
  targetId: string;
  userId: string;
  // Attached right away when the caller saves the reference itself; otherwise claimAsset attaches it later
  attached?: boolean;
};

/**
 * Checks, resizes and re-encodes an image for its purpose, stores it and records the asset.
 * Throws InvalidImageError for anything that isn't a usable image.
 */
export async function storeImage(input: Buffer, { purpose, targetId, userId, attached = false }: StoreImageOptions) {
  const image = await processImage(input, uploadPurposeSpec(purpose));
  const key = `${purpose.replaceAll(".", "/")}/${randomUUID()}.${image.extension}`;
  await storage.put(key, image.body, image.contentType);

  try {
    return await AssetModel.create({
      key,
      purpose,
      target: targetId,
      contentType: image.contentType,
      size: image.body.length,
      width: image.width,
      height: image.height,
      uploadedBy: userId,
      attachedAt: attached ? new Date() : null,
    });
  } catch (error) {
    await storage.delete(key).catch(() => { });
    throw error;
  }
}
