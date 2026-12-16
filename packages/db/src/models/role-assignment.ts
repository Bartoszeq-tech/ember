import { Schema, model, type InferSchemaType } from "mongoose";

const roleAssignmentSchema = new Schema(
  {
    userId: { type: String, required: true },
    role: { type: Schema.Types.ObjectId, ref: "Role", required: true },
  },
  { timestamps: true },
);

roleAssignmentSchema.index({ userId: 1, role: 1 }, { unique: true });

export type RoleAssignment = InferSchemaType<typeof roleAssignmentSchema>;
export const RoleAssignmentModel = model("RoleAssignment", roleAssignmentSchema);
