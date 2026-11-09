import { Schema, model, type InferSchemaType } from "mongoose";

const assetSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    purpose: { type: String, required: true },
    target: { type: String, required: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    uploadedBy: { type: String, required: true },
    // Null until something references the asset; unattached assets are swept after a grace period
    attachedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);

assetSchema.index({ attachedAt: 1, createdAt: 1 });

export type Asset = InferSchemaType<typeof assetSchema>;
export const AssetModel = model("Asset", assetSchema);
