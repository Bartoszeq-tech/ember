import { UPLOAD_PURPOSES, type UploadPurpose, type UploadPurposeSpec } from "@anymatch/contracts";

type UploadPurposeHandler = {
  authorize(user: { id: string }, targetId: string): Promise<boolean>;
};

export type RegisteredUploadPurpose = UploadPurposeHandler & UploadPurposeSpec & { key: UploadPurpose };

const purposes = new Map<UploadPurpose, RegisteredUploadPurpose>();

export function registerUploadPurpose(key: UploadPurpose, handler: UploadPurposeHandler) {
  if (purposes.has(key)) {
    throw new Error(`Upload purpose "${key}" is already registered`);
  }
  purposes.set(key, { ...UPLOAD_PURPOSES[key], ...handler, key });
}

export function getUploadPurpose(key: UploadPurpose) {
  return purposes.get(key);
}
