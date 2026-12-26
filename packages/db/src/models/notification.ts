import { Schema, model, type InferSchemaType } from "mongoose";

const KEEP_SECONDS = 30 * 24 * 60 * 60;

// One message to one person through one channel (email, …). Works as a queue: pending ones are sent and retried
const notificationSchema = new Schema(
  {
    // Says what the message is about, so the same one is never queued twice
    key: { type: String, required: true },
    userId: { type: String, required: true },
    channel: { type: String, required: true },
    kind: { type: String, required: true },
    data: { type: Schema.Types.Mixed, required: true },
    // "skipped" is for people who can't be reached anymore (deleted, suspended)
    status: { type: String, enum: ["pending", "sent", "skipped", "failed"], default: "pending" },
    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, required: true },
    error: { type: String, default: null },
  },
  { timestamps: true },
);

notificationSchema.index({ key: 1 }, { unique: true });
notificationSchema.index({ status: 1, nextAttemptAt: 1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: KEEP_SECONDS });

export type Notification = InferSchemaType<typeof notificationSchema>;
export const NotificationModel = model("Notification", notificationSchema);
