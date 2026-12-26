import { splitMentions, type BoardRole, type CreateCommentInput } from "@ember/contracts";
import { BoardMemberModel, BoardModel, CardCommentModel, CardModel, type CardComment } from "@ember/db";
import { currentLog } from "../../core/audit/index.js";
import { ForbiddenError, NotFoundError } from "../../core/errors.js";
import { enqueueNotification } from "../../core/notifications/index.js";
import { loadProfiles } from "./boards.service.js";
import { syncCardImages } from "./card-images.js";
import { commentExcerpt } from "./comment-text.js";
import { logCommentAdded, logCommentDeleted } from "./content.audit.js";
import { editableCardBoard } from "./content.service.js";

type StoredComment = CardComment & { _id: unknown };

async function toCommentDtos(comments: StoredComment[]) {
  const profiles = await loadProfiles(comments.flatMap((comment) => comment.author ?? []));
  return comments.map((comment) => {
    const profile = comment.author ? profiles.get(comment.author) : undefined;
    return {
      id: String(comment._id),
      text: comment.text,
      author: {
        // Null when the account is gone or the comment was imported
        id: profile?.id ?? null,
        name: profile?.name ?? comment.importedAuthor ?? "Deleted user",
        username: profile?.username ?? null,
        image: profile?.image ?? null,
      },
      createdAt: comment.createdAt.toISOString(),
      editedAt: comment.editedAt?.toISOString() ?? null,
    };
  });
}

async function findComment(id: string) {
  const comment = await CardCommentModel.findById(id).lean();
  if (!comment) {
    throw new NotFoundError("Comment");
  }
  return comment;
}

// The board a comment is on, for access checks. Comments on archived cards can't be changed, like the card itself
export async function editableCommentBoard(id: string) {
  return editableCardBoard(String((await findComment(id)).card));
}

// Newest first
export async function listComments(cardId: string, { cursor, limit }: { cursor?: string; limit: number }) {
  const comments = await CardCommentModel.find({ card: cardId, ...(cursor && { _id: { $lt: cursor } }) })
    .sort({ _id: -1 })
    .limit(limit + 1)
    .lean();
  const page = comments.slice(0, limit);
  return { items: await toCommentDtos(page), nextCursor: comments.length > limit ? String(page.at(-1)!._id) : null };
}

/**
 * Emails the board's members mentioned in a comment, except its author and anyone mentioned before an edit.
 * Never throws: the comment is already saved.
 */
async function notifyMentioned(comment: StoredComment, author: { id: string; name: string }, previousText = "") {
  try {
    if (!comment.text.includes("@")) return;
    const memberIds = await BoardMemberModel.distinct("userId", { board: comment.board });
    const byUsername = new Map(
      [...(await loadProfiles(memberIds)).values()].flatMap((user) => (user.username ? [[user.username.toLowerCase(), user.id] as const] : [])),
    );
    const mentioned = (text: string) => new Set(splitMentions(text, byUsername).flatMap((part) => (part.username ? byUsername.get(part.username)! : [])));
    const before = mentioned(previousText);
    const recipients = [...mentioned(comment.text)].filter((id) => id !== author.id && !before.has(id));
    if (!recipients.length) return;

    const [card, board] = await Promise.all([
      CardModel.findById(comment.card, "title").lean(),
      BoardModel.findById(comment.board, "name").lean(),
    ]);
    if (!card || !board) return;
    for (const userId of recipients) {
      await enqueueNotification(userId, `mention:${String(comment._id)}:${userId}`, {
        kind: "comment-mention",
        data: {
          cardId: String(comment.card),
          boardId: String(comment.board),
          // Titles can span lines, which an email subject can't
          title: card.title.replace(/\s+/g, " "),
          board: board.name,
          author: author.name.replace(/\s+/g, " "),
          excerpt: commentExcerpt(comment.text, 500),
        },
      });
    }
  } catch (error) {
    currentLog().error({ err: error, commentId: String(comment._id) }, "Could not notify people mentioned in a comment");
  }
}

export async function createComment({ cardId, text }: CreateCommentInput, boardId: string, author: { id: string; name: string }) {
  const comment = (await CardCommentModel.create({ board: boardId, card: cardId, author: author.id, text })).toObject();
  await syncCardImages(cardId);
  await logCommentAdded(cardId, String(comment._id));
  await notifyMentioned(comment, author);
  return (await toCommentDtos([comment]))[0]!;
}

// Only its author can change what a comment says; board admins can delete it
export async function updateComment(id: string, text: string, author: { id: string; name: string }) {
  const comment = await findComment(id);
  if (comment.author !== author.id) {
    throw new ForbiddenError("You can only edit your own comments");
  }
  if (comment.text === text) return;
  const saved = await CardCommentModel.findOneAndUpdate({ _id: id }, { $set: { text, editedAt: new Date() } }, { new: true }).lean();
  if (!saved) {
    throw new NotFoundError("Comment");
  }
  await syncCardImages(String(comment.card));
  await notifyMentioned(saved, author, comment.text);
}

export async function deleteComment(id: string, userId: string, role: BoardRole) {
  const comment = await findComment(id);
  if (comment.author !== userId && role !== "admin") {
    throw new ForbiddenError("Only board admins can delete other people's comments");
  }
  const { deletedCount } = await CardCommentModel.deleteOne({ _id: id });
  if (!deletedCount) return;
  await syncCardImages(String(comment.card));
  const [dto] = await toCommentDtos([comment]);
  await logCommentDeleted(String(comment.card), comment.author === userId ? null : dto!.author.name);
}
