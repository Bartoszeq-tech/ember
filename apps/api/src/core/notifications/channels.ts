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
  "comment-mention": {
    cardId: string;
    boardId: string;
    title: string;
    board: string;
    author: string;
    excerpt: string;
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
    async send(recipient, message, id) {
      const url = appUrl(`/boards/${message.data.boardId}?card=${message.data.cardId}`);
      const envelope = { to: recipient.email, idempotencyKey: `notification/${id}` };
      if (message.kind === "comment-mention") {
        const { title, board, author, excerpt } = message.data;
        await sendEmail({ ...envelope, template: "comment-mention", props: { title, board, author, excerpt, name: recipient.name, url } });
      } else {
        const { cardId: _cardId, boardId: _boardId, ...details } = message.data;
        await sendEmail({ ...envelope, template: "card-reminder", props: { ...details, name: recipient.name, url, settingsUrl: appUrl("/account") } });
      }
    },
  },
};
