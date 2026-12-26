import { DEFAULT_ACCESS_SETTINGS, OAUTH_PROVIDERS } from "@ember/contracts";
import { Schema, model, type InferSchemaType } from "mongoose";

export const INSTANCE_SETTINGS_ID = "instance";

const oauthProviderSchema = new Schema(
  {
    id: { type: String, enum: OAUTH_PROVIDERS, required: true },
    enabled: { type: Boolean, default: false },
    clientId: { type: String, required: true },
    // Encrypted with BETTER_AUTH_SECRET
    clientSecret: { type: String, required: true },
    // Microsoft's tenant
    tenantId: { type: String, default: null },
    // Address of a self-hosted GitLab
    url: { type: String, default: null },
  },
  { _id: false, id: false },
);

const accessSchema = new Schema(
  {
    passwordSignIn: { type: Boolean, default: DEFAULT_ACCESS_SETTINGS.passwordSignIn },
    linkByEmail: { type: Boolean, default: DEFAULT_ACCESS_SETTINGS.linkByEmail },
    providers: { type: [oauthProviderSchema], default: [] },
  },
  { _id: false },
);

// A single document; a missing one means every setting is at its default
const instanceSettingsSchema = new Schema(
  {
    _id: { type: String, default: INSTANCE_SETTINGS_ID },
    access: { type: accessSchema, default: () => ({}) },
  },
  { timestamps: true, versionKey: false },
);

export type InstanceSettings = InferSchemaType<typeof instanceSettingsSchema>;
export const InstanceSettingsModel = model("InstanceSettings", instanceSettingsSchema);
