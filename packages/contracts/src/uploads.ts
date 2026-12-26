import { z } from "zod";

const MB = 1024 * 1024;

export type UploadPurposeSpec = {
  maxBytes: number;
  width: number;
  height: number;
  // "contain" pads to the exact size with transparency so nothing gets cropped, "cover" fills and crops,
  // "inside" keeps the proportions and only shrinks images larger than width x height
  fit: "contain" | "cover" | "inside";
};

// Every kind of image the app accepts, keyed "<entity>.<field>" (e.g. "board.background": { maxBytes: 5 * MB,
// width: 1920, height: 1080, fit: "cover" }). The API also has to register an authorize handler for each one.
export const UPLOAD_PURPOSES = {
  "board.banner": { maxBytes: 5 * MB, width: 1920, height: 640, fit: "cover" },
  // A user's own profile picture; the target is the user
  "user.avatar": { maxBytes: 5 * MB, width: 512, height: 512, fit: "cover" },
  // Pictures in a card's description and comments; the target is the card
  "card.image": { maxBytes: 10 * MB, width: 2400, height: 2400, fit: "inside" },
} as const satisfies Record<string, UploadPurposeSpec>;

export type UploadPurpose = keyof typeof UPLOAD_PURPOSES & string;

export const UPLOAD_PURPOSE_KEYS = Object.keys(UPLOAD_PURPOSES) as UploadPurpose[];

export const MAX_UPLOAD_BYTES = Math.max(MB, ...Object.values<UploadPurposeSpec>(UPLOAD_PURPOSES).map((spec) => spec.maxBytes));

export function uploadPurposeSpec(purpose: UploadPurpose): UploadPurposeSpec {
  return UPLOAD_PURPOSES[purpose];
}

export const uploadPurpose = z
  .string()
  .refine((key): key is UploadPurpose => Object.hasOwn(UPLOAD_PURPOSES, key), "Unknown upload purpose");

export const UPLOAD_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"] as const;

export type UploadResult = { id: string; url: string };
