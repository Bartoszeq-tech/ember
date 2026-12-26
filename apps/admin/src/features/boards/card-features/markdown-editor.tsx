"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  BoldIcon,
  CheckIcon,
  CodeIcon,
  HeadingIcon,
  ImageIcon,
  ItalicIcon,
  LinkIcon,
  ListChecksIcon,
  ListIcon,
  ListOrderedIcon,
  QuoteIcon,
  StrikethroughIcon,
  XIcon,
} from "lucide-react";
import { UPLOAD_IMAGE_TYPES } from "@ember/contracts";
import { toast } from "sonner";
import { Markdown } from "@/components/shared/markdown";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { uploadImage, validateImage } from "@/lib/uploads";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/trpc/errors";
import { matchPeople, mentionBefore, MentionPicker } from "../comments/mention-picker";
import type { BoardMemberSummary } from "../content/use-board-data";
import { useEditing } from "../live/live-provider";

type MarkdownEditorProps = {
  // The saved text; when it changes while the editor is open, someone else saved it
  current: string;
  // The card pictures are uploaded for
  cardId: string;
  maxLength: number;
  placeholder?: string;
  // `initial` is the text the editor opened with
  onSave: (value: string, initial: string) => void;
  onClose: () => void;
  // What others are told is being edited; null for something nobody else can see yet
  editing?: string | null;
  // Text to start from instead of the saved one
  draft?: string;
  // Gets the text as it's typed. With it, leaving the editor doesn't save: the owner keeps the draft
  onDraft?: (text: string) => void;
  // Puts labelled buttons under the text instead of the small ones in the toolbar
  submitLabel?: string;
  // For narrow places: starts a few lines tall, with only the most used buttons
  compact?: boolean;
  // Offered when typing "@"
  people?: BoardMemberSummary[];
};

// Stands in for a picture until it has uploaded
const UPLOADING = /!\[Uploading [^\]]*…\]\(\)\n?/g;

// The buttons a compact editor has
const COMPACT_TOOLS = new Set(["Bold", "Italic", "Bulleted list", "Code", "Link"]);

type Edit = { before: string; after?: string; placeholder?: string; line?: boolean };

/**
 * Writes Markdown with a toolbar and a preview. Pictures can be added with the button, pasted or dropped in;
 * they upload right away and land in the text as ![name](url).
 * Ctrl/Cmd+Enter saves, Escape cancels, Ctrl/Cmd+B, I and K format. Leaving the editor with changes saves them.
 */
export function MarkdownEditor({
  current,
  cardId,
  maxLength,
  placeholder,
  onSave,
  onClose,
  editing = "description",
  draft,
  onDraft,
  submitLabel,
  compact,
  people,
}: MarkdownEditorProps) {
  const [initial] = useState(current);
  const [value, setValue] = useState(draft ?? initial);
  useEditing(editing);
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [uploads, setUploads] = useState(0);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const latest = useRef({ value, initial, closed: false, onSave, onDraft });
  latest.current = { ...latest.current, value, initial, onSave, onDraft };

  useEffect(() => {
    if (!latest.current.closed) latest.current.onDraft?.(value.replace(UPLOADING, ""));
  }, [value]);

  // The people offered for the "@…" at the cursor; Escape puts them away until another "@" is typed
  const pickerId = useId();
  const [cursor, setCursor] = useState(-1);
  const [dismissed, setDismissed] = useState(-1);
  const [active, setActive] = useState(0);
  const mention = people && cursor >= 0 && mode === "write" ? mentionBefore(value, cursor) : null;
  const offered = mention && mention.start !== dismissed ? matchPeople(people!, mention.query) : [];
  const picking = offered.length > 0;
  useEffect(() => setActive(0), [mention?.query, mention?.start]);

  function pickPerson(person: BoardMemberSummary) {
    const field = fieldRef.current;
    if (!mention || !field) return;
    const inserted = `@${person.username} `;
    const at = mention.start + inserted.length;
    setValue(value.slice(0, mention.start) + inserted + value.slice(cursor).replace(/^ /, ""));
    setCursor(-1);
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(at, at);
    });
  }

  useEffect(() => {
    fieldRef.current?.focus();
    const length = fieldRef.current?.value.length ?? 0;
    fieldRef.current?.setSelectionRange(length, length);
    // Unsaved text is kept when the editor goes away, e.g. the card window is closed while typing
    return () => {
      // Read on the way out: every render replaces the object
      const state = latest.current;
      const text = state.value.replace(UPLOADING, "").trim();
      if (!state.closed && !state.onDraft && text && text !== state.initial.trim()) state.onSave(text, state.initial);
    };
  }, []);

  function finish(save: boolean) {
    latest.current.closed = true;
    if (save && value.trim() && value.trim() !== initial.trim()) onSave(value.trim(), initial);
    onClose();
  }

  // Wraps the selection (or a placeholder) in markers, or prefixes each selected line
  function apply({ before, after = "", placeholder: hint = "", line }: Edit) {
    const field = fieldRef.current;
    if (!field) return;
    const { selectionStart: start, selectionEnd: end } = field;
    let next: string;
    let cursor: [number, number];
    if (line) {
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const block = value.slice(lineStart, end) || hint;
      const prefixed = block
        .split("\n")
        .map((text, index) => before.replace("1.", `${index + 1}.`) + text)
        .join("\n");
      next = value.slice(0, lineStart) + prefixed + value.slice(Math.max(end, lineStart));
      cursor = [lineStart, lineStart + prefixed.length];
    } else {
      const selected = value.slice(start, end) || hint;
      next = value.slice(0, start) + before + selected + after + value.slice(end);
      cursor = [start + before.length, start + before.length + selected.length];
    }
    setValue(next);
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(...cursor);
    });
  }

  function insertAtCursor(text: string) {
    const field = fieldRef.current;
    const at = field?.selectionStart ?? value.length;
    setValue((current) => current.slice(0, at) + text + current.slice(at));
    return at;
  }

  async function upload(files: Iterable<File>) {
    for (const file of files) {
      const problem = validateImage(file, "card.image");
      if (problem) {
        toast.error(problem);
        continue;
      }
      const name = file.name.replace(/\.[^.]+$/, "").replace(/[[\]]/g, "") || "image";
      const marker = `![Uploading ${name}…]()`;
      insertAtCursor(`${marker}\n`);
      setUploads((count) => count + 1);
      try {
        const asset = await uploadImage("card.image", cardId, file);
        setValue((current) => current.replace(marker, `![${name}](${asset.url})`));
      } catch (error) {
        setValue((current) => current.replace(`${marker}\n`, ""));
        toast.error(getErrorMessage(error, "Upload failed"));
      } finally {
        setUploads((count) => count - 1);
      }
    }
  }

  const tools: { label: string; icon: typeof BoldIcon; edit: Edit; shortcut?: string }[] = [
    { label: "Bold", icon: BoldIcon, edit: { before: "**", after: "**", placeholder: "bold text" }, shortcut: "b" },
    { label: "Italic", icon: ItalicIcon, edit: { before: "_", after: "_", placeholder: "italic text" }, shortcut: "i" },
    { label: "Strikethrough", icon: StrikethroughIcon, edit: { before: "~~", after: "~~", placeholder: "text" } },
    { label: "Heading", icon: HeadingIcon, edit: { before: "## ", line: true, placeholder: "Heading" } },
    { label: "Bulleted list", icon: ListIcon, edit: { before: "- ", line: true, placeholder: "Item" } },
    { label: "Numbered list", icon: ListOrderedIcon, edit: { before: "1. ", line: true, placeholder: "Item" } },
    { label: "Task list", icon: ListChecksIcon, edit: { before: "- [ ] ", line: true, placeholder: "Task" } },
    { label: "Quote", icon: QuoteIcon, edit: { before: "> ", line: true, placeholder: "Quote" } },
    { label: "Code", icon: CodeIcon, edit: { before: "`", after: "`", placeholder: "code" } },
    { label: "Link", icon: LinkIcon, edit: { before: "[", after: "](https://)", placeholder: "link text" }, shortcut: "k" },
  ];

  return (
    <div
      className="overflow-hidden rounded-lg border bg-background shadow-xs focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <div className="flex flex-wrap items-center gap-0.5 border-b bg-muted/40 p-1">
        <SegmentedControl
          size="sm"
          label="Editor mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: "write", label: "Write" },
            { value: "preview", label: "Preview" },
          ]}
          className="mr-1"
        />
        {mode === "write" &&
          tools.filter((tool) => !compact || COMPACT_TOOLS.has(tool.label)).map(({ label, icon: Icon, edit, shortcut }) => (
            <Button
              key={label}
              variant="ghost"
              size="icon-xs"
              aria-label={label}
              title={shortcut ? `${label} (Ctrl+${shortcut.toUpperCase()})` : label}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => apply(edit)}
            >
              <Icon />
            </Button>
          ))}
        {mode === "write" && (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Add image"
            title="Add image (or paste / drop one)"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => fileRef.current?.click()}
          >
            <ImageIcon />
          </Button>
        )}
        <span className="ml-auto flex items-center gap-0.5">
          {uploads > 0 && <Spinner className="mr-1 size-3.5 text-muted-foreground" />}
          {!submitLabel && (
            <>
              <Button size="icon-xs" aria-label="Save" title="Save (Ctrl+Enter)" disabled={uploads > 0} onClick={() => finish(true)}>
                <CheckIcon />
              </Button>
              <Button variant="ghost" size="icon-xs" aria-label="Cancel" title="Cancel (Esc)" onClick={() => finish(false)}>
                <XIcon />
              </Button>
            </>
          )}
        </span>
      </div>

      {current !== initial && (
        <p role="status" className="border-b bg-amber-500/10 px-3 py-1.5 text-xs text-amber-800 dark:text-amber-300">
          Someone else saved a new version while you were editing. You can compare the two when you save; cancel to see theirs.
        </p>
      )}
      {mode === "write" ? (
        <textarea
          ref={fieldRef}
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-label={placeholder ?? "Text"}
          {...(people && {
            role: "combobox",
            "aria-autocomplete": "list" as const,
            "aria-expanded": picking,
            "aria-controls": picking ? pickerId : undefined,
            "aria-activedescendant": picking ? `${pickerId}-${active}` : undefined,
          })}
          onChange={(event) => {
            setValue(event.target.value);
            setCursor(event.target.selectionStart);
          }}
          onSelect={(event) => setCursor(event.currentTarget.selectionStart === event.currentTarget.selectionEnd ? event.currentTarget.selectionStart : -1)}
          onBlur={() => setCursor(-1)}
          onPaste={(event) => {
            const images = [...event.clipboardData.files].filter((file) => file.type.startsWith("image/"));
            if (images.length) {
              event.preventDefault();
              void upload(images);
            }
          }}
          onDragOver={(event) => event.dataTransfer.types.includes("Files") && event.preventDefault()}
          onDrop={(event) => {
            if (event.dataTransfer.files.length) {
              event.preventDefault();
              void upload(event.dataTransfer.files);
            }
          }}
          onKeyDown={(event) => {
            event.stopPropagation();
            const mod = event.ctrlKey || event.metaKey;
            if (picking && !mod && !event.nativeEvent.isComposing) {
              const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
              if (step) {
                event.preventDefault();
                setActive((index) => (index + step + offered.length) % offered.length);
                return;
              }
              if (event.key === "Enter" || event.key === "Tab") {
                event.preventDefault();
                pickPerson(offered[Math.min(active, offered.length - 1)]!);
                return;
              }
              if (event.key === "Escape") {
                event.preventDefault();
                setDismissed(mention!.start);
                return;
              }
            }
            if (event.key === "Escape") {
              event.preventDefault();
              finish(false);
            } else if (mod && event.key === "Enter") {
              event.preventDefault();
              if (!uploads) finish(true);
            } else if (mod) {
              const tool = tools.find((entry) => entry.shortcut === event.key.toLowerCase());
              if (tool) {
                event.preventDefault();
                apply(tool.edit);
              }
            }
          }}
          className={cn(compact ? "min-h-20" : "min-h-40 font-mono", "field-sizing-content block max-h-[60svh] w-full resize-none bg-transparent px-3 py-2 text-sm outline-none placeholder:font-sans placeholder:text-muted-foreground")}
        />
      ) : (
        <div className={cn("max-h-[60svh] overflow-y-auto px-3 py-2", compact ? "min-h-20" : "min-h-40")}>
          {value.trim() ? <Markdown>{value}</Markdown> : <p className="text-sm text-muted-foreground">Nothing to preview.</p>}
        </div>
      )}
      {picking && <MentionPicker id={pickerId} people={offered} active={Math.min(active, offered.length - 1)} onPick={pickPerson} />}
      {submitLabel && (
        <div className="flex items-center gap-1.5 border-t bg-muted/40 p-1.5">
          <Button size="sm" title={`${submitLabel} (Ctrl+Enter)`} disabled={uploads > 0 || !value.trim()} onClick={() => finish(true)}>
            {submitLabel}
          </Button>
          <Button variant="ghost" size="sm" title="Cancel (Esc)" onClick={() => finish(false)}>
            Cancel
          </Button>
        </div>
      )}
      <input
        ref={fileRef}
        type="file"
        accept={UPLOAD_IMAGE_TYPES.join(",")}
        multiple
        className="hidden"
        onChange={(event) => {
          if (event.target.files) void upload([...event.target.files]);
          event.target.value = "";
        }}
      />
    </div>
  );
}
