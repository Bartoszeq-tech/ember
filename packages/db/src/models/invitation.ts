import { Schema, model, type InferSchemaType } from "mongoose";

const invitationRoleSchema = new Schema(
  {
    role: { type: Schema.Types.ObjectId, ref: "Role", required: true },
    tournament: { type: Schema.Types.ObjectId, ref: "Tournament", default: null },
  },
  { _id: false },
);

const invitationSchema = new Schema(
  {
    email: { type: String, required: true },
    // Lowercased like better-auth's username field; displayUsername keeps the casing as typed
    username: { type: String, required: true },
    displayUsername: { type: String, required: true },
    firstName: { type: String, default: "" },
    lastName: { type: String, default: "" },
    locale: { type: String, required: true },
    roles: { type: [invitationRoleSchema], default: [] },
    tokenHash: { type: String, required: true },
    status: { type: String, enum: ["pending", "accepted", "revoked"], default: "pending" },
    expiresAt: { type: Date, required: true },
    invitedBy: { type: String, required: true },
    lastSentAt: { type: Date, default: null },
    sendCount: { type: Number, default: 0 },
    acceptedAt: { type: Date, default: null },
    acceptedUserId: { type: String, default: null },
  },
  { timestamps: true },
);

invitationSchema.index({ tokenHash: 1 }, { unique: true });
invitationSchema.index({ status: 1, email: 1 });
invitationSchema.index({ status: 1, username: 1 });

export type Invitation = InferSchemaType<typeof invitationSchema>;
export const InvitationModel = model("Invitation", invitationSchema);
