import { Schema, model, type InferSchemaType } from "mongoose";

const roleSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    // Permission keys granted by this role; "*" grants every permission
    permissions: { type: [String], default: [] },
    // Built-in roles are created on startup and cannot be edited or deleted
    system: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export type Role = InferSchemaType<typeof roleSchema>;
export const RoleModel = model("Role", roleSchema);
