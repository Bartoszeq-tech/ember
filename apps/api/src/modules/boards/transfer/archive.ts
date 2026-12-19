import { brotliCompressSync, brotliDecompressSync, constants, crc32 } from "node:zlib";

/**
 * The .ember board archive: one binary file holding a board, its content and its images.
 *
 *   offset  size  field (integers are unsigned big-endian)
 *   0       4     magic "EMBR"
 *   4       1     format version
 *   5       1     kind, 1 = board
 *   6       2     flags, 0 for now
 *   8       4     manifest length in bytes, as stored (compressed)
 *   12      4     blob section length in bytes
 *   16      M     manifest: UTF-8 JSON, Brotli-compressed
 *   16+M    B     blobs: the images back to back, stored as they are (WebP doesn't compress any further)
 *   16+M+B  4     CRC-32 of every byte before it
 *
 * The manifest lists each blob's length in order, so the blob offsets follow from it. Nothing else references
 * byte offsets, which keeps the manifest small and lets it be read without touching the images.
 */

const MAGIC = Buffer.from("EMBR", "ascii");
const HEADER_BYTES = 16;
const TRAILER_BYTES = 4;
export const ARCHIVE_VERSION = 1;
const KIND_BOARD = 1;

// Generous for 5000 cards with long descriptions, and still a hard stop for a decompression bomb
const MAX_MANIFEST_BYTES = 64 * 1024 * 1024;

export class InvalidArchiveError extends Error { }

export function encodeArchive(manifest: unknown, blobs: Buffer[]) {
  const json = Buffer.from(JSON.stringify(manifest), "utf8");
  const compressed = brotliCompressSync(json, {
    params: {
      [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT,
      [constants.BROTLI_PARAM_QUALITY]: 9,
      [constants.BROTLI_PARAM_SIZE_HINT]: json.length,
    },
  });
  const blobBytes = blobs.reduce((total, blob) => total + blob.length, 0);

  const header = Buffer.alloc(HEADER_BYTES);
  MAGIC.copy(header, 0);
  header.writeUInt8(ARCHIVE_VERSION, 4);
  header.writeUInt8(KIND_BOARD, 5);
  header.writeUInt16BE(0, 6);
  header.writeUInt32BE(compressed.length, 8);
  header.writeUInt32BE(blobBytes, 12);

  const body = Buffer.concat([header, compressed, ...blobs]);
  const trailer = Buffer.alloc(TRAILER_BYTES);
  trailer.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([body, trailer]);
}

export type DecodedArchive = {
  manifest: unknown;
  // Slices of the input, without copying
  blob(offset: number, length: number): Buffer;
  blobBytes: number;
};

export function decodeArchive(file: Buffer): DecodedArchive {
  if (file.length < HEADER_BYTES + TRAILER_BYTES || !file.subarray(0, 4).equals(MAGIC)) {
    throw new InvalidArchiveError("This isn't an Ember board file");
  }
  const version = file.readUInt8(4);
  if (version > ARCHIVE_VERSION) {
    throw new InvalidArchiveError("This board was exported by a newer version of Ember. Update this instance first.");
  }
  if (version < 1 || file.readUInt8(5) !== KIND_BOARD) {
    throw new InvalidArchiveError("This isn't an Ember board file");
  }

  const manifestBytes = file.readUInt32BE(8);
  const blobBytes = file.readUInt32BE(12);
  if (HEADER_BYTES + manifestBytes + blobBytes + TRAILER_BYTES !== file.length) {
    throw new InvalidArchiveError("The file is incomplete or damaged");
  }
  const checksumAt = file.length - TRAILER_BYTES;
  if (crc32(file.subarray(0, checksumAt)) !== file.readUInt32BE(checksumAt)) {
    throw new InvalidArchiveError("The file is damaged (checksum mismatch)");
  }

  let manifest: unknown;
  try {
    const json = brotliDecompressSync(file.subarray(HEADER_BYTES, HEADER_BYTES + manifestBytes), {
      maxOutputLength: MAX_MANIFEST_BYTES,
    });
    manifest = JSON.parse(json.toString("utf8"));
  } catch {
    throw new InvalidArchiveError("The board data in this file can't be read");
  }

  const blobsAt = HEADER_BYTES + manifestBytes;
  return {
    manifest,
    blobBytes,
    blob(offset, length) {
      if (offset < 0 || length < 0 || offset + length > blobBytes) {
        throw new InvalidArchiveError("The file is incomplete or damaged");
      }
      return file.subarray(blobsAt + offset, blobsAt + offset + length);
    },
  };
}
