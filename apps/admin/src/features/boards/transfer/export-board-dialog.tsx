"use client";

import { useState } from "react";
import { DownloadIcon } from "lucide-react";
import { toast } from "sonner";
import { BOARD_ARCHIVE_EXTENSION } from "@ember/contracts";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { getErrorMessage } from "@/trpc/errors";
import { downloadBoard } from "./api";

type ExportBoardDialogProps = {
  board: { id: string; name: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ExportBoardDialog({ board, open, onOpenChange }: ExportBoardDialogProps) {
  const [images, setImages] = useState(true);
  const [pending, setPending] = useState(false);

  async function download() {
    setPending(true);
    try {
      await downloadBoard(board.id, { images });
      toast.success(`Exported “${board.name}”`);
      onOpenChange(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Export failed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Export board</DialogTitle>
          <DialogDescription>
            Downloads the whole board as one {BOARD_ARCHIVE_EXTENSION} file: its sections, lists, cards, comments, labels and fields.
            Archived cards aren&apos;t included.
            Import it here or on another Ember instance.
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="export-images">Include images</FieldLabel>
              <FieldDescription className="text-xs">
                The banner and pictures in card descriptions and comments. Turn off for a much smaller file.
              </FieldDescription>
            </FieldContent>
            <Switch id="export-images" checked={images} onCheckedChange={setImages} disabled={pending} />
          </Field>
        </FieldGroup>
        <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
          The file lists the names and emails of members and assignees, so the import can match them to accounts.
          Share it only with people who may see that.
        </p>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={pending} />}>Cancel</DialogClose>
          <Button onClick={download} disabled={pending}>
            {pending ? <Spinner /> : <DownloadIcon />}
            Download
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
