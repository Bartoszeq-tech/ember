import { Schema, model, type InferSchemaType } from "mongoose";

// Named palette entries rather than hex values, so the admin UI can pick shades per theme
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
    // Permission keys granted by this role; "*" grants every permission
    permissions: { type: [String], default: [] },
    // Built-in roles are created on startup and cannot be edited or deleted
    system: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export type Role = InferSchemaType<typeof roleSchema>;
export const RoleModel = model("Role", roleSchema);
