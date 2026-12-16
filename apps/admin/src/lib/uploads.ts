import { UPLOAD_IMAGE_TYPES, uploadPurposeSpec, type UploadPurpose, type UploadResult } from "@ember/contracts";

export const formatMegabytes = (bytes: number) => `${Math.round(bytes / 1024 / 1024)} MB`;

// Mirrors the server checks so obvious mistakes fail before the upload starts
export function validateImage(file: File, purpose: UploadPurpose): string | null {
  const { maxBytes } = uploadPurposeSpec(purpose);
  if (!(UPLOAD_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return "Use a PNG, JPEG, WebP, GIF or AVIF image";
  }
  if (file.size > maxBytes) {
    return `The file is larger than ${formatMegabytes(maxBytes)}`;
  }
  return null;
}

export async function uploadImage(purpose: UploadPurpose, targetId: string, file: File): Promise<UploadResult> {
  const body = new FormData();
  body.append("file", file);

  const params = new URLSearchParams({ purpose, target: targetId });
  const response = await fetch(`/uploads?${params}`, { method: "POST", body, credentials: "include" });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error ?? "Upload failed");
  }
  return data as UploadResult;
}
