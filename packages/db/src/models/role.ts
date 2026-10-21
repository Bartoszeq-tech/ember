import { Schema, model, type InferSchemaType } from "mongoose";

export const ROLE_COLORS = [
  "slate",
  "red",
  "orange",
  "amber",
  "lime",
  "emerald",
  "teal",
  "sky",
  "blue",
  "indigo",
  "violet",
  "pink",
] as const;

export type RoleColor = (typeof ROLE_COLORS)[number];

export const DEFAULT_ROLE_COLOR: RoleColor = "slate";

const roleSchema = new Schema(
  {
    name: { type: String, required: true },
    description: { type: String, default: "" },
    color: { type: String, enum: ROLE_COLORS, default: DEFAULT_ROLE_COLOR },
    permissions: { type: [String], default: [] },
    system: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export type Role = InferSchemaType<typeof roleSchema>;
export const RoleModel = model("Role", roleSchema);
