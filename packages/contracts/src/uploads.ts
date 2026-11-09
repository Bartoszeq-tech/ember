import { z } from "zod";

const MB = 1024 * 1024;

export type UploadPurposeSpec = {
  maxBytes: number;
  width: number;
  height: number;
  // "contain" pads to the exact size with transparency so nothing gets cropped, "cover" fills and crops
  fit: "contain" | "cover";
};

export const UPLOAD_PURPOSES = {
  "tournament.logo": { maxBytes: 2 * MB, width: 512, height: 512, fit: "contain" },
  "tournament.banner": { maxBytes: 5 * MB, width: 1500, height: 500, fit: "cover" },
} as const satisfies Record<string, UploadPurposeSpec>;

export type UploadPurpose = keyof typeof UPLOAD_PURPOSES;

export const UPLOAD_PURPOSE_KEYS = Object.keys(UPLOAD_PURPOSES) as [UploadPurpose, ...UploadPurpose[]];

export const uploadPurpose = z.enum(UPLOAD_PURPOSE_KEYS);

export const UPLOAD_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"] as const;

export type UploadResult = { id: string; url: string };
