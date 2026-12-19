"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUpIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { BOARD_ARCHIVE_EXTENSION, MAX_BOARD_IMPORT_BYTES } from "@ember/contracts";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { boardPath } from "@/config/navigation";
import { formatMegabytes } from "@/lib/uploads";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import { importBoard } from "./api";

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// `trigger` is the element that opens the dialog, e.g. <Button />
export function ImportBoardDialog({ trigger, children }: { trigger: React.ReactElement; children: React.ReactNode }) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [restoreMembers, setRestoreMembers] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  function onOpenChange(next: boolean) {
    if (pending) return;
    setOpen(next);
    if (!next) {
      setFile(null);
      setError(null);
    }
  }

  function pick(next: File | undefined) {
    if (!next) return;
    setError(null);
    if (!next.name.toLowerCase().endsWith(BOARD_ARCHIVE_EXTENSION)) {
      setError(new Error(`Choose a ${BOARD_ARCHIVE_EXTENSION} file exported from Ember`));
      return;
    }
    if (next.size > MAX_BOARD_IMPORT_BYTES) {
      setError(new Error(`The file is larger than ${formatMegabytes(MAX_BOARD_IMPORT_BYTES)}`));
      return;
    }
    setFile(next);
  }

  async function submit() {
    if (!file) return;
    setPending(true);
    setError(null);
    try {
      const result = await importBoard(file, { restoreMembers });
      await utils.boards.list.invalidate();
      const notes = [
        result.skipped.people > 0 && `${plural(result.skipped.people, "person")} had no account here`,
        result.skipped.images > 0 && `${plural(result.skipped.images, "image")} couldn't be read`,
      ].filter(Boolean);
      toast.success(`Imported “${result.name}”`, {
        description: [`${plural(result.cards, "card")}, ${plural(result.members, "member")}.`, ...notes].join(" "),
      });
      setPending(false);
      onOpenChange(false);
      router.push(boardPath(result.id));
    } catch (caught) {
      setError(caught instanceof Error ? caught : new Error("Import failed"));
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={trigger}>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Import board</DialogTitle>
          <DialogDescription>
            Creates a new board from a {BOARD_ARCHIVE_EXTENSION} file. You&apos;ll be its admin.
          </DialogDescription>
        </DialogHeader>

        <FieldGroup>
          {error && <ErrorAlert error={error} />}

          {file ? (
            <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 ring-1 ring-foreground/10">
              <FileUpIcon className="size-5 shrink-0 text-muted-foreground" />
              <div className="grid min-w-0 flex-1">
                <span className="truncate text-sm font-medium">{file.name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{formatSize(file.size)}</span>
              </div>
              <Button variant="ghost" size="icon-sm" aria-label="Choose another file" disabled={pending} onClick={() => setFile(null)}>
                <XIcon />
              </Button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                pick(event.dataTransfer.files[0]);
              }}
              className={cn(
                "flex h-32 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-foreground/15 text-sm font-medium text-muted-foreground transition-colors outline-none hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50",
                dragging && "border-primary bg-primary/5 text-foreground",
              )}
            >
              <FileUpIcon className="size-6" />
              {dragging ? "Drop to choose" : `Drop a ${BOARD_ARCHIVE_EXTENSION} file or click to browse`}
              <span className="text-xs font-normal">Up to {formatMegabytes(MAX_BOARD_IMPORT_BYTES)}</span>
            </button>
          )}

          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="import-members">Restore members</FieldLabel>
              <FieldDescription className="text-xs">
                Adds people from the file who have an account here, matched by email, with their board roles and
                card assignments. Off: only you, and assignments of others are dropped.
              </FieldDescription>
            </FieldContent>
            <Switch id="import-members" checked={restoreMembers} onCheckedChange={setRestoreMembers} disabled={pending} />
          </Field>
        </FieldGroup>

        <input
          ref={inputRef}
          type="file"
          accept={BOARD_ARCHIVE_EXTENSION}
          className="hidden"
          onChange={(event) => {
            pick(event.target.files?.[0]);
            event.target.value = "";
          }}
        />

        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={pending} />}>Cancel</DialogClose>
          <Button onClick={submit} disabled={!file || pending}>
            {pending && <Spinner />}
            {pending ? "Importing…" : "Import board"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
