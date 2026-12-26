import { env } from "../config/env.js";
import { sendEmail } from "../email/index.js";

// Everything people can be notified about, with what each message needs to know
export type NotificationData = {
  "card-reminder": {
    cardId: string;
    boardId: string;
    title: string;
    board: string;
    list: string;
    due: string | null;
    automatic: boolean;
  };
};
export type NotificationKind = keyof NotificationData;
export type NotificationMessage = { [K in NotificationKind]: { kind: K; data: NotificationData[K] } }[NotificationKind];

export type Recipient = { id: string; name: string; email: string };

/**
 * A way to reach people. Throwing makes the queue try again later, with the same `id`, so a channel can avoid
 * delivering twice.
 */
type Channel = { send: (recipient: Recipient, message: NotificationMessage, id: string) => Promise<void> };

const appUrl = (path: string) => new URL(path, env.CORS_ORIGIN).toString();

/**
 * Every notification goes out through each of these. To add one (like push to the Android app), give it an entry
 * here; it can do nothing for people who haven't set it up.
 */
export const channels: Record<string, Channel> = {
  email: {
    async send(recipient, { data }, id) {
      const { cardId, boardId, ...details } = data;
      await sendEmail({
        to: recipient.email,
        template: "card-reminder",
        props: { ...details, name: recipient.name, url: appUrl(`/boards/${boardId}?card=${cardId}`), settingsUrl: appUrl("/account") },
        idempotencyKey: `notification/${id}`,
      });
    },
  },
};
