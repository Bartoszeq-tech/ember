import type { FastifyBaseLogger } from "fastify";
import { isDuplicateKeyError, NotificationModel } from "@ember/db";
import { auth } from "../auth/index.js";
import { shutdownSignal } from "../lifecycle.js";
import { channels, type NotificationMessage } from "./channels.js";

const MAX_ATTEMPTS = 6;
const RETRY_BASE_MS = 60_000;
// How long a claimed message is left alone; if the process dies while sending, it's picked up again after this
const CLAIM_MS = 5 * 60_000;

/**
 * Queues a message to one person on every channel. `key` identifies the message: queueing it again does nothing,
 * so it's safe to retry and to call from several API instances at once.
 */
export async function enqueueNotification(userId: string, key: string, message: NotificationMessage) {
  for (const channel of Object.keys(channels)) {
    try {
      await NotificationModel.create({ ...message, key: `${channel}:${key}`, userId, channel, nextAttemptAt: new Date() });
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
    }
  }
}

async function findRecipient(userId: string) {
  const user = await (await auth.$context).internalAdapter.findUserById(userId);
  return user && !(user as typeof user & { suspended?: boolean | null }).suspended ? user : null;
}

// Sends what's waiting, one at a time to stay within email providers' rate limits
export async function deliverNotifications(log: FastifyBaseLogger) {
  while (!shutdownSignal.aborted) {
    const now = Date.now();
    // Claiming moves the next attempt ahead, so other instances don't take the same message
    const item = await NotificationModel.findOneAndUpdate(
      { status: "pending", nextAttemptAt: { $lte: new Date(now) } },
      { $set: { nextAttemptAt: new Date(now + CLAIM_MS) }, $inc: { attempts: 1 } },
      { sort: { nextAttemptAt: 1 }, new: true },
    ).lean();
    if (!item) return;

    const id = String(item._id);
    const details = { notification: id, kind: item.kind, channel: item.channel, recipientId: item.userId, attempt: item.attempts };
    try {
      const recipient = await findRecipient(item.userId);
      const channel = channels[item.channel];
      if (recipient && channel) {
        await channel.send(recipient, { kind: item.kind, data: item.data } as NotificationMessage, id);
      }
      await NotificationModel.updateOne({ _id: id }, { $set: { status: recipient && channel ? "sent" : "skipped", error: null } });
      log.info(details, recipient && channel ? "Notification sent" : "Notification skipped: nobody to send it to");
    } catch (error) {
      const failed = item.attempts >= MAX_ATTEMPTS;
      log[failed ? "error" : "warn"]({ ...details, err: error }, failed ? "Gave up on a notification" : "Could not send a notification, will retry");
      await NotificationModel.updateOne(
        { _id: id },
        {
          $set: {
            status: failed ? "failed" : "pending",
            nextAttemptAt: new Date(now + RETRY_BASE_MS * 2 ** (item.attempts - 1)),
            error: error instanceof Error ? error.message : String(error),
          },
        },
      );
    }
  }
}
