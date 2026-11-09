import { Schema, model, type InferSchemaType } from "mongoose";

export const INSTANCE_SETTINGS_ID = "instance";

// A single document; a missing one means every setting is at its default
const instanceSettingsSchema = new Schema(
  {
    _id: { type: String, default: INSTANCE_SETTINGS_ID },
    // Disabled rather than enabled, so games added in code later start out enabled
    disabledGames: { type: [String], default: [] },
  },
  { timestamps: true, versionKey: false },
);

export type InstanceSettings = InferSchemaType<typeof instanceSettingsSchema>;
export const InstanceSettingsModel = model("InstanceSettings", instanceSettingsSchema);
