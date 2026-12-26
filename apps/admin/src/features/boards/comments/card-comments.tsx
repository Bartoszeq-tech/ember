"use client";

import { useEffect, useMemo, useState } from "react";
import { COMMENT_MAX_LENGTH } from "@ember/contracts";
import { PencilIcon, ReplyIcon, Trash2Icon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Markdown } from "@/components/shared/markdown";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { CardActivityEntry } from "@/features/activity/components/card-activity";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import type { CardComment } from "@/trpc/types";
import { MarkdownEditor } from "../card-features/markdown-editor";
import { commentsInput, useBoardContent } from "../content/board-content-provider";
import { useBoardDetail, useBoardMembers } from "../content/use-board-data";
import { mentionable, rehypeMentions, type Mentionable } from "./mentions";

const fullTime = new Intl.DateTimeFormat("en", { dateStyle: "full", timeStyle: "short" });

// Unsent comments by card, so closing the card's window (or a failed send) doesn't lose them. Gone after a reload
const drafts = new Map<string, string>();

function DeleteComment({ onDelete }: { onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="ghost" size="icon-xs" aria-label="Delete comment" title="Delete" className="text-muted-foreground hover:text-destructive" />}>
        <Trash2Icon />
      </PopoverTrigger>
      <PopoverContent align="end" className="grid w-64 gap-3 p-3">
        <div className="grid gap-1">
          <PopoverTitle className="text-sm font-semibold text-foreground">Delete this comment?</PopoverTitle>
          <PopoverDescription>It will be gone for good.</PopoverDescription>
        </div>
        <div className="flex justify-end gap-1.5">
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
          >
            Delete comment
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

type CommentProps = {
  comment: CardComment;
  cardId: string;
  people: Mentionable;
  mine: boolean;
  // Whether this person can change comments on the card at all
  canComment: boolean;
  isAdmin: boolean;
  onReply: (username: string) => void;
};

function Comment({ comment, cardId, people, mine, canComment, isAdmin, onReply }: CommentProps) {
  const { actions } = useBoardContent();
  const members = useBoardMembers();
  const [editing, setEditing] = useState(false);
  const { author } = comment;
  const createdAt = new Date(comment.createdAt);
  const username = author.username;

  return (
    <li className="group/comment flex gap-2.5" aria-label={`Comment by ${author.name}`}>
      <UserAvatar user={author} className="size-7 shrink-0 rounded-lg after:rounded-lg" fallbackClassName="rounded-lg text-[0.6875rem]" />
      <div className="min-w-0 flex-1">
        <div className="flex min-h-7 items-center gap-2">
          <p className="min-w-0 flex-1 text-xs leading-5 text-muted-foreground">
            <span className="mr-1.5 text-sm font-semibold text-foreground">{author.name}</span>
            <time dateTime={comment.createdAt} title={fullTime.format(createdAt)} className="whitespace-nowrap">
              {formatRelative(createdAt)}
            </time>
            {comment.editedAt && <span title={`Edited ${fullTime.format(new Date(comment.editedAt))}`}> · edited</span>}
          </p>
          {canComment && !editing && (
            // Shown on hover, but always there for touch screens and while its popover is open
            <div className="flex shrink-0 opacity-0 transition-opacity group-hover/comment:opacity-100 focus-within:opacity-100 has-data-popup-open:opacity-100 pointer-coarse:opacity-100">
              {!mine && username && people.has(username.toLowerCase()) && (
                <Button variant="ghost" size="icon-xs" aria-label="Reply" title="Reply" className="text-muted-foreground" onClick={() => onReply(username)}>
                  <ReplyIcon />
                </Button>
              )}
              {mine && (
                <Button variant="ghost" size="icon-xs" aria-label="Edit comment" title="Edit" className="text-muted-foreground" onClick={() => setEditing(true)}>
                  <PencilIcon />
                </Button>
              )}
              {(mine || isAdmin) && <DeleteComment onDelete={() => void actions.deleteComment(cardId, comment.id)} />}
            </div>
          )}
        </div>
        {editing && canComment ? (
          <MarkdownEditor
            cardId={cardId}
            current={comment.text}
            maxLength={COMMENT_MAX_LENGTH}
            editing={`comment:${comment.id}`}
            submitLabel="Save"
            compact
            people={members}
            onSave={(text) => void actions.editComment(cardId, comment.id, text)}
            onClose={() => setEditing(false)}
          />
        ) : (
          <Markdown rehypePlugins={[[rehypeMentions, people]]}>{comment.text}</Markdown>
        )}
      </div>
    </li>
  );
}

// Where someone writes a new comment, and the one being sent
function NewComment({ cardId, writing, setWriting, people }: { cardId: string; writing: number | null; setWriting: (update: (current: number | null) => number | null) => void; people: Mentionable }) {
  const { actions } = useBoardContent();
  const members = useBoardMembers();
  const [sending, setSending] = useState<string | null>(null);

  async function send(text: string) {
    setSending(text);
    const saved = await actions.addComment(cardId, text);
    setSending(null);
    if (!saved) {
      // Whatever was started meanwhile comes after it
      const newer = drafts.get(cardId);
      drafts.set(cardId, newer ? `${text}\n\n${newer}` : text);
      setWriting((current) => (current ?? 0) + 1);
    }
  }

  return (
    <>
      {writing !== null ? (
        <MarkdownEditor
          key={writing}
          cardId={cardId}
          current=""
          draft={drafts.get(cardId)}
          onDraft={(text) => (text.trim() ? drafts.set(cardId, text) : drafts.delete(cardId))}
          placeholder="Write a comment… Use @ to mention someone."
          maxLength={COMMENT_MAX_LENGTH}
          editing={null}
          submitLabel="Comment"
          compact
          people={members}
          onSave={(text) => void send(text)}
          onClose={() => {
            drafts.delete(cardId);
            setWriting(() => null);
          }}
        />
      ) : (
        <button
          type="button"
          onClick={() => setWriting(() => 0)}
          className="h-9 w-full rounded-lg border bg-background px-3 text-left text-sm text-muted-foreground outline-none hover:border-ring/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {drafts.has(cardId) ? "Continue your comment…" : "Write a comment…"}
        </button>
      )}
      {sending !== null && (
        <div className="mt-3 flex items-start gap-2.5 opacity-60" role="status" aria-label="Sending comment">
          <span className="flex h-6 w-7 shrink-0 items-center justify-center">
            <Spinner className="size-3.5" />
          </span>
          <Markdown rehypePlugins={[[rehypeMentions, people]]} className="min-w-0 flex-1">
            {sending}
          </Markdown>
        </div>
      )}
    </>
  );
}

type TimelineMode = "all" | "comments";
const MODE_KEY = "ember:card-timeline";

// Whether the card's history shows between its comments; remembered on this device
function useTimelineMode() {
  const [mode, setMode] = useState<TimelineMode>("all");
  useEffect(() => {
    try {
      if (localStorage.getItem(MODE_KEY) === "comments") setMode("comments");
    } catch {
      // Storage can be blocked; the choice then lasts until the window closes
    }
  }, []);
  const change = (next: TimelineMode) => {
    setMode(next);
    try {
      localStorage.setItem(MODE_KEY, next);
    } catch {}
  };
  return [mode, change] as const;
}

const HISTORY_PAGE = 20;

/**
 * Comments and history in one list, newest first. Each is loaded in pages of its own, so entries older than what the
 * other one has loaded so far wait: something that belongs above them may still be missing.
 */
function useTimeline(cardId: string, withHistory: boolean) {
  const comments = trpc.comments.list.useInfiniteQuery(commentsInput(cardId), { getNextPageParam: (page) => page.nextCursor });
  const history = trpc.cards.activity.useInfiniteQuery(
    { id: cardId, limit: HISTORY_PAGE },
    { getNextPageParam: (page) => page.nextCursor, enabled: withHistory },
  );
  const commentItems = (comments.data?.pages ?? []).flatMap((page) => page.items).map((comment) => ({ kind: "comment" as const, at: Date.parse(comment.createdAt), comment }));
  const allEvents = withHistory ? (history.data?.pages ?? []).flatMap((page) => page.items) : [];
  const eventItems = allEvents.map((event) => ({ kind: "event" as const, at: Date.parse(event.at), event }));

  const commentsFrom = comments.hasNextPage ? (commentItems.at(-1)?.at ?? 0) : 0;
  const historyFrom = withHistory && history.hasNextPage ? (eventItems.at(-1)?.at ?? 0) : 0;
  const from = Math.max(commentsFrom, historyFrom);
  return {
    // Added comments are in the list themselves
    items: [...commentItems, ...eventItems.filter((item) => item.event.action !== "card.commented")].filter((item) => item.at >= from).sort((a, b) => b.at - a.at),
    error: comments.error ?? (withHistory ? history.error : null),
    isPending: comments.isPending || (withHistory && history.isPending),
    hasMore: from > 0,
    isLoadingMore: comments.isFetchingNextPage || history.isFetchingNextPage,
    // Continues with the one holding the list back
    loadMore: () => void (commentsFrom >= historyFrom ? comments.fetchNextPage() : history.fetchNextPage()),
  };
}

// What people said about a card and what happened to it, beside its details (below them on small screens)
export function CardComments({ cardId, canComment, className }: { cardId: string; canComment: boolean; className?: string }) {
  const { meId } = useBoardContent();
  const members = useBoardMembers();
  const isAdmin = useBoardDetail()?.myRole === "admin";
  const people = useMemo(() => mentionable(members, meId), [members, meId]);
  const [mode, setMode] = useTimelineMode();
  const timeline = useTimeline(cardId, mode === "all");
  // The number restarts the editor, to pick up a changed draft
  const [writing, setWriting] = useState<number | null>(null);

  function reply(username: string) {
    const draft = drafts.get(cardId)?.trimEnd();
    drafts.set(cardId, `${draft ? `${draft} ` : ""}@${username} `);
    setWriting((current) => (current ?? 0) + 1);
  }

  return (
    <section aria-label="Comments and activity" className={cn("flex min-h-0 flex-col", className)}>
      <header className="flex h-8 shrink-0 items-center gap-2 border-y bg-muted/70 pr-1 pl-4">
        <h3 className="flex-1 truncate text-xs font-semibold tracking-wide text-muted-foreground uppercase">Activity</h3>
        <SegmentedControl
          size="sm"
          label="What to show"
          value={mode}
          onChange={setMode}
          options={[
            { value: "all", label: "All" },
            { value: "comments", label: "Comments" },
          ]}
          className="bg-transparent"
        />
      </header>
      {canComment && (
        <div className="shrink-0 px-4 pt-3">
          <NewComment cardId={cardId} writing={writing} setWriting={setWriting} people={people} />
        </div>
      )}
      <div className="grid content-start gap-4 px-4 py-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:[scrollbar-width:thin]">
        {timeline.error ? (
          <ErrorAlert error={timeline.error} />
        ) : timeline.isPending ? (
          <Skeleton className="h-12 w-2/3" />
        ) : timeline.items.length > 0 ? (
          <ul className="grid gap-4">
            {timeline.items.map((item) =>
              item.kind === "event" ? (
                <CardActivityEntry key={item.event.id} event={item.event} />
              ) : (
                <Comment
                  key={item.comment.id}
                  comment={item.comment}
                  cardId={cardId}
                  people={people}
                  mine={item.comment.author.id === meId}
                  canComment={canComment}
                  isAdmin={isAdmin}
                  onReply={reply}
                />
              ),
            )}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{mode === "all" ? "Nothing yet." : "No comments yet."}</p>
        )}
        {timeline.hasMore && (
          <Button variant="ghost" size="sm" className="justify-self-center text-muted-foreground" disabled={timeline.isLoadingMore} onClick={timeline.loadMore}>
            {timeline.isLoadingMore && <Spinner />}
            Show older
          </Button>
        )}
      </div>
    </section>
  );
}
