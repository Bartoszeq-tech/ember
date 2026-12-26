import sharp, { type Metadata } from "sharp";
import type { UploadPurposeSpec } from "@ember/contracts";

// SVG is deliberately missing: it can carry scripts, and sharp would happily rasterize it
const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp", "gif", "avif", "heif"]);

const MAX_INPUT_PIXELS = 50_000_000;

// Formats whose pages are frames of an animation (in HEIF they're separate pictures)
const ANIMATED_FORMATS = new Set(["gif", "webp"]);
// Counted over all frames. The first bounds how long reading takes, the second the memory writing needs
const MAX_ANIMATION_INPUT_PIXELS = 250_000_000;
const MAX_ANIMATION_OUTPUT_PIXELS = 40_000_000;

export class InvalidImageError extends Error { }

export type ProcessedImage = {
  body: Buffer;
  contentType: string;
  extension: string;
  width: number;
  height: number;
};

/**
 * The size to give an animation's frames. Same shape as a still image gets, but never enlarged (the page scales
 * it up instead), and smaller still when there are so many frames that the whole would get too big.
 */
function animationSize({ width, height, pages }: { width: number; height: number; pages: number }, spec: UploadPurposeSpec) {
  const inside = Math.min(1, spec.width / width, spec.height / height);
  const box = spec.fit === "inside" ? { width: width * inside, height: height * inside } : { width: spec.width, height: spec.height };
  const scale = Math.min(
    1,
    spec.fit === "contain" ? Math.max(width / box.width, height / box.height) : Math.min(width / box.width, height / box.height),
    Math.sqrt(MAX_ANIMATION_OUTPUT_PIXELS / (box.width * box.height * pages)),
  );
  return { width: Math.max(1, Math.floor(box.width * scale)), height: Math.max(1, Math.floor(box.height * scale)) };
}

async function processAnimation(input: Buffer, frames: { width: number; height: number; pages: number }, spec: UploadPurposeSpec): Promise<ProcessedImage> {
  if (frames.width * frames.height * frames.pages > MAX_ANIMATION_INPUT_PIXELS) {
    throw new InvalidImageError("This animation is too long or too large. Use a shorter or smaller one");
  }
  const { data, info } = await sharp(input, { animated: true, limitInputPixels: MAX_ANIMATION_INPUT_PIXELS })
    .resize({ ...animationSize(frames, spec), fit: spec.fit === "inside" ? "fill" : spec.fit, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    // Low effort: several times faster over many frames, for slightly larger files
    .webp({ quality: 80, effort: 1 })
    .toBuffer({ resolveWithObject: true });
  // `info.height` is all frames stacked on top of each other
  return { body: data, contentType: "image/webp", extension: "webp", width: info.width, height: info.pageHeight ?? info.height };
}

export async function processImage(input: Buffer, spec: UploadPurposeSpec): Promise<ProcessedImage> {
  let metadata: Metadata;
  try {
    metadata = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
  } catch {
    throw new InvalidImageError("The file is not a readable image");
  }
  const { format, width, height, pages = 1 } = metadata;
  if (!format || !ACCEPTED_FORMATS.has(format)) {
    throw new InvalidImageError("Unsupported image format, use PNG, JPEG, WebP, GIF or AVIF");
  }

  try {
    if (pages > 1 && ANIMATED_FORMATS.has(format)) {
      return await processAnimation(input, { width, height, pages }, spec);
    }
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
  } catch (error) {
    if (error instanceof InvalidImageError) {
      throw error;
    }
    throw new InvalidImageError("The image could not be processed");
  }
}
