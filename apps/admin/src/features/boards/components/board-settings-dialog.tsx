"use client";

import { updateBoardInput, type BoardColor } from "@ember/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { ErrorAlert } from "@/components/shared/error-alert";
import { ImageUpload } from "@/components/shared/image-upload";
import { FormInput } from "@/components/shared/form-input";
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
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { trpc } from "@/trpc/client";
import type { BoardDetail } from "@/trpc/types";
import { boardPaint } from "../board-styles";
import { BoardColorPicker } from "./board-color-picker";

const FORM_ID = "board-settings-form";
const settingsSchema = updateBoardInput.pick({ name: true, color: true }).required();
type SettingsValues = z.infer<typeof settingsSchema>;

type BoardSettingsDialogProps = {
  board: BoardDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function BoardSettingsDialog({ board, open, onOpenChange }: BoardSettingsDialogProps) {
  const utils = trpc.useUtils();
  const form = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    values: { name: board.name, color: board.color as BoardColor },
    // When someone else changes the board, only what isn't being edited here follows
    resetOptions: { keepDirtyValues: true },
  });
  const { isDirty, dirtyFields } = form.formState;

  // The banner placeholder follows the color picked in the form, before it's saved
  const color = form.watch("color");

  const invalidate = () => Promise.all([utils.boards.byId.invalidate({ id: board.id }), utils.boards.list.invalidate(), utils.boards.others.invalidate()]);

  // Banner changes are saved as soon as the upload finishes, separately from the form
  const updateBanner = trpc.boards.update.useMutation({ onSuccess: invalidate });
  async function saveBanner(assetId: string | null) {
    await updateBanner.mutateAsync({ id: board.id, banner: assetId });
    toast.success(assetId ? "Banner updated" : "Banner removed");
  }

  const updateBoard = trpc.boards.update.useMutation({
    onSuccess: async () => {
      await invalidate();
      toast.success("Board updated");
      onOpenChange(false);
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) updateBoard.reset();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Board settings</DialogTitle>
          <DialogDescription>Rename the board or change how it looks.</DialogDescription>
        </DialogHeader>
        <form id={FORM_ID} onSubmit={form.handleSubmit((values) => updateBoard.mutate({ id: board.id, ...(dirtyFields.name && { name: values.name }), ...(dirtyFields.color && { color: values.color }) }))} noValidate>
          <FieldGroup>
            {updateBoard.error && <ErrorAlert error={updateBoard.error} />}
            <FormInput control={form.control} name="name" label="Name" autoComplete="off" />
            <Controller
              control={form.control}
              name="color"
              render={({ field }) => (
                <Field>
                  <FieldLabel>Background</FieldLabel>
                  <BoardColorPicker value={field.value} onChange={field.onChange} disabled={updateBoard.isPending} />
                </Field>
              )}
            />
            <Field>
              <FieldLabel>Banner</FieldLabel>
              <FieldDescription className="text-xs">
                Covers the background on the board&apos;s header and tile. Saved as soon as it uploads.
              </FieldDescription>
              <ImageUpload
                purpose="board.banner"
                targetId={board.id}
                value={board.bannerUrl}
                onChange={saveBanner}
                emptyPaint={boardPaint(color).background}
              />
            </Field>
          </FieldGroup>
        </form>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <Button type="submit" form={FORM_ID} disabled={updateBoard.isPending || !isDirty}>
            {updateBoard.isPending && <Spinner />}
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
