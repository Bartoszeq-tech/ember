import sharp from "sharp";
import type { UploadPurposeSpec } from "@ember/contracts";

// SVG is deliberately missing: it can carry scripts, and sharp would happily rasterize it
const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp", "gif", "avif", "heif"]);

const MAX_INPUT_PIXELS = 50_000_000;

export class InvalidImageError extends Error { }

export type ProcessedImage = {
  body: Buffer;
  contentType: string;
  extension: string;
  width: number;
  height: number;
};

export async function processImage(input: Buffer, spec: UploadPurposeSpec): Promise<ProcessedImage> {
  let format: string | undefined;
  try {
    format = (await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata()).format;
  } catch {
    throw new InvalidImageError("The file is not a readable image");
  }
  if (!format || !ACCEPTED_FORMATS.has(format)) {
    throw new InvalidImageError("Unsupported image format, use PNG, JPEG, WebP, GIF or AVIF");
  }

  try {
    const { data, info } = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize({
        width: spec.width,
        height: spec.height,
        fit: spec.fit,
        withoutEnlargement: spec.fit === "inside",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .webp({ quality: 85 })
      .toBuffer({ resolveWithObject: true });

    return { body: data, contentType: "image/webp", extension: "webp", width: info.width, height: info.height };
  } catch {
    throw new InvalidImageError("The image could not be processed");
  }
}