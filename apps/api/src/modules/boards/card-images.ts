import { AssetModel } from "@ember/db";
import { releaseAssets } from "../../core/uploads/index.js";
import { registerUploadPurpose } from "../../core/uploads/index.js";
import { assertBoardRole } from "./boards.access.js";
import { cardBoard } from "./content.service.js";

/**
 * Pictures in card descriptions. An upload starts unattached and belongs to the card it was uploaded for.
 * Saving the description attaches the images it uses and releases the ones it no longer uses; released and
 * never-saved uploads are removed by the upload sweeper after a day. Deleting a card deletes its images.
 */

// Anyone who can edit the card (members and admins of its board) can upload pictures for it
registerUploadPurpose("card.image", {
  async authorize(user, cardId) {
    try {
      await assertBoardRole(user.id, await cardBoard(cardId), "member");
      return true;
    } catch {
      return false;
    }
  },
});

// Storage keys look like card/image/<uuid>.webp; the description holds them inside their public URLs
const IMAGE_KEY = /card\/image\/[0-9a-f-]{36}\.webp/g;

export async function syncCardImages(cardId: string, markdown: string | null) {
  const keys = [...new Set(markdown?.match(IMAGE_KEY) ?? [])];
  await AssetModel.updateMany(
    { purpose: "card.image", target: cardId, key: { $in: keys }, attachedAt: null },
    { attachedAt: new Date() },
  );
  await AssetModel.updateMany(
    { purpose: "card.image", target: cardId, key: { $nin: keys }, attachedAt: { $ne: null } },
    { attachedAt: null },
  );
}

// Call inside the transaction that deletes the cards; delete the returned ids with deleteAssets once committed
export async function releaseCardImages(cardIds: string[]) {
  if (!cardIds.length) {
    return [];
  }
  const images = await AssetModel.find({ purpose: "card.image", target: { $in: cardIds } }, "_id").lean();
  const ids = images.map((image) => image._id);
  await releaseAssets(ids);
  return ids;
}
