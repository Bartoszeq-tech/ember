import { BOARD_ROLES } from "@ember/contracts";
import { Schema, model, type InferSchemaType } from "mongoose";

// Who can open a board and what they can do on it; separate from the app-wide roles in RoleAssignment
const boardMemberSchema = new Schema(
  {
    board: { type: Schema.Types.ObjectId, ref: "Board", required: true },
    userId: { type: String, required: true },
    role: { type: String, enum: BOARD_ROLES, required: true },
    // Whether this person marked the board as a favorite; only they see it
    favorite: { type: Boolean, default: false },
    addedBy: { type: String, default: null },
  },
  { timestamps: true },
);

boardMemberSchema.index({ board: 1, userId: 1 }, { unique: true });
boardMemberSchema.index({ userId: 1 });

export type BoardMember = InferSchemaType<typeof boardMemberSchema>;
export const BoardMemberModel = model("BoardMember", boardMemberSchema);
