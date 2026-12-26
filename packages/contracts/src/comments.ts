import { z } from "zod";
import { objectId } from "./common.js";

export const COMMENT_MAX_LENGTH = 10_000;

const text = z
  .string()
  .trim()
  .min(1, "Write something first")
  .max(COMMENT_MAX_LENGTH, `Keep it under ${COMMENT_MAX_LENGTH} characters`);

export const createCommentInput = z.object({ cardId: objectId, text });
export const updateCommentInput = z.object({ id: objectId, text });

export type CreateCommentInput = z.infer<typeof createCommentInput>;
export type UpdateCommentInput = z.infer<typeof updateCommentInput>;

/**
 * Splits text into plain parts and mentions of the given usernames (lowercase). "@bob." at the end of a sentence
 * still means bob, and the @ in an email address or a link doesn't count.
 */
export function splitMentions(text: string, usernames: { has: (username: string) => boolean }) {
  const parts: { text: string; username: string | null }[] = [];
  let end = 0;
  for (const match of text.matchAll(/(?<![\w@./])@([a-zA-Z0-9_.]+)/g)) {
    const username = [match[1]!, match[1]!.replace(/\.+$/, "")].find((name) => usernames.has(name.toLowerCase()));
    if (!username) continue;
    if (match.index > end) parts.push({ text: text.slice(end, match.index), username: null });
    end = match.index + 1 + username.length;
    parts.push({ text: text.slice(match.index, end), username: username.toLowerCase() });
  }
  if (end < text.length) parts.push({ text: text.slice(end), username: null });
  return parts;
}
