import { DEFAULT_ROLE_COLOR, ROLE_COLORS } from "@anymatch/contracts";
import { Schema, model, type InferSchemaType } from "mongoose";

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
