"use client";

import { CopyIcon } from "lucide-react";
import { toast } from "sonner";
import { Markdown } from "@/components/shared/markdown";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useBoardContent } from "../content/board-content-provider";

/** Someone saved the same text while you were editing it. `null` is a description that was removed. */
export type Conflict = {
  cardId: string;
  field: "title" | "description";
  mine: string | null;
  theirs: string | null;
};

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied");
  } catch {
    // The clipboard needs HTTPS and permission
    toast.error("Could not copy the text");
  }
}

function Version({ label, field, text }: { label: string; field: Conflict["field"]; text: string | null }) {
  return (
    <section className="grid min-w-0 content-start gap-1.5">
      <header className="flex h-7 items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-muted-foreground">{label}</h3>
        {text !== null && (
          <Button variant="ghost" size="icon-xs" aria-label={`Copy: ${label}`} title="Copy the text" onClick={() => void copyText(text)}>
            <CopyIcon />
          </Button>
        )}
      </header>
      <div className="max-h-[45svh] overflow-y-auto rounded-lg border bg-muted/30 px-3 py-2 text-sm wrap-anywhere">
        {text === null ? <p className="text-muted-foreground italic">Removed</p> : field === "description" ? <Markdown>{text}</Markdown> : text}
      </div>
    </section>
  );
}

// Asks which version to keep; only the buttons close it, so a stray click or Escape can't throw the text away. It belongs to the board, not the card window, since closing a card saves its text too
export function ConflictDialog() {
  const { conflict, resolveConflict } = useBoardContent();
  return (
    <Dialog open={conflict !== null}>
      <DialogContent showCloseButton={false} className="sm:max-w-3xl">
        {conflict && (
          <>
            <DialogHeader>
              <DialogTitle>Someone else changed this {conflict.field} too</DialogTitle>
              <DialogDescription>
                It was saved while you were editing, so yours isn&apos;t saved yet. Pick the version to keep. To combine them, copy yours first.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 sm:grid-cols-2">
              <Version label="Saved version" field={conflict.field} text={conflict.theirs} />
              <Version label="Your version" field={conflict.field} text={conflict.mine} />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => resolveConflict("theirs")}>
                Keep saved version
              </Button>
              <Button onClick={() => resolveConflict("mine")}>Replace with mine</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
