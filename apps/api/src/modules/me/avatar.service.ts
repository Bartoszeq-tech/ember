import { createHash } from "node:crypto";
import { AVATAR_SOURCES, type AvatarSource, type UpdateAvatarInput } from "@ember/contracts";
import { AssetModel } from "@ember/db";
import { audit, auditNoop, diff, targets } from "../../core/audit/index.js";
import { auth } from "../../core/auth/index.js";
import { InvalidOperationError, NotFoundError } from "../../core/errors.js";
import { assetUrl, claimAsset, deleteAssets, releaseAssets } from "../../core/uploads/index.js";

// The fields better-auth stores for a user's picture: `image` is what every avatar in the app shows,
// avatarSource and avatarAsset say where it comes from so it can be resolved again, e.g. after an email change
type AvatarUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  avatarSource?: string | null;
  avatarAsset?: string | null;
};

const GRAVATAR_SIZE = 256;

// d=404 makes Gravatar answer 404 for emails without a picture, so the avatar falls back to initials
export function gravatarUrl(email: string) {
  const hash = createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
  return `https://gravatar.com/avatar/${hash}?s=${GRAVATAR_SIZE}&d=404`;
}

function readSource(value: string | null | undefined): AvatarSource {
  return (AVATAR_SOURCES as readonly string[]).includes(value ?? "") ? (value as AvatarSource) : "initials";
}

async function uploadUrl(assetId: string | null | undefined) {
  if (!assetId) {
    return null;
  }
  return assetUrl(await AssetModel.findById(assetId, "key").lean());
}

async function resolveImage(source: AvatarSource, email: string, assetId: string | null | undefined) {
  if (source === "gravatar") {
    return gravatarUrl(email);
  }
  if (source === "upload") {
    return uploadUrl(assetId);
  }
  return null;
}

async function findAvatarUser(id: string) {
  const ctx = await auth.$context;
  const user = (await ctx.internalAdapter.findUserById(id)) as AvatarUser | null;
  if (!user) {
    throw new NotFoundError("User");
  }
  return user;
}

export async function getAvatar(userId: string) {
  const user = await findAvatarUser(userId);
  return {
    source: readSource(user.avatarSource),
    // Kept while another source is picked, so switching back doesn't need a new upload
    uploadUrl: await uploadUrl(user.avatarAsset),
    gravatarUrl: gravatarUrl(user.email),
  };
}

export async function updateAvatar(userId: string, input: UpdateAvatarInput) {
  const ctx = await auth.$context;
  const user = await findAvatarUser(userId);
  const previousAsset = user.avatarAsset ?? null;
  const nextAsset = input.upload === undefined ? previousAsset : input.upload;

  if (input.source === "upload" && !nextAsset) {
    throw new InvalidOperationError("Upload a picture first");
  }

  if (nextAsset && nextAsset !== previousAsset) {
    await claimAsset(nextAsset, { purpose: "user.avatar", targetId: userId, userId });
  }
  const replaced = previousAsset && previousAsset !== nextAsset ? [previousAsset] : [];

  const image = await resolveImage(input.source, user.email, nextAsset);
  try {
    await ctx.internalAdapter.updateUser(userId, { avatarSource: input.source, avatarAsset: nextAsset, image });
  } catch (error) {
    if (nextAsset && nextAsset !== previousAsset) {
      await releaseAssets([nextAsset]);
    }
    throw error;
  }

  // Detached only once the user no longer points at it, then removed for good
  await releaseAssets(replaced);
  await deleteAssets(replaced);

  const changes = diff(
    { source: readSource(user.avatarSource), upload: previousAsset },
    { source: input.source, upload: nextAsset },
    ["source", "upload"],
  );
  if (changes.length) {
    await audit("auth.avatar_changed", { target: targets.user(user), changes });
  } else {
    auditNoop();
  }

  return getAvatar(userId);
}

// The Gravatar picture follows the email, so it has to be resolved again when the email changes
export async function refreshAvatarAfterEmailChange(userId: string) {
  const ctx = await auth.$context;
  const user = await findAvatarUser(userId);
  if (readSource(user.avatarSource) === "gravatar") {
    await ctx.internalAdapter.updateUser(userId, { image: gravatarUrl(user.email) });
  }
}

// Called once the user is gone, so the uploaded picture doesn't outlive them
export async function deleteAvatarUpload(user: { avatarAsset?: string | null }) {
  if (user.avatarAsset) {
    await releaseAssets([user.avatarAsset]);
    await deleteAssets([user.avatarAsset]);
  }
}
