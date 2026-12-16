import { uploadPurposeSpec, type UploadPurpose, type UploadPurposeSpec } from "@ember/contracts";

type UploadPurposeHandler = {
  authorize(user: { id: string }, targetId: string): Promise<boolean>;
};

export type RegisteredUploadPurpose = UploadPurposeHandler & UploadPurposeSpec & { key: UploadPurpose };

const purposes = new Map<UploadPurpose, RegisteredUploadPurpose>();

export function registerUploadPurpose(key: UploadPurpose, handler: UploadPurposeHandler) {
  if (purposes.has(key)) {
    throw new Error(`Upload purpose "${key}" is already registered`);
  }
  purposes.set(key, { ...uploadPurposeSpec(key), ...handler, key });
}

export function getUploadPurpose(key: UploadPurpose) {
  return purposes.get(key);
}
