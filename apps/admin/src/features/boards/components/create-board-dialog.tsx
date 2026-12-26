"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBoardInput, DEFAULT_BOARD_COLOR, type CreateBoardInput } from "@ember/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { ErrorAlert } from "@/components/shared/error-alert";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { boardPath } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import { boardPaint } from "../board-styles";
import { BoardColorPicker } from "./board-color-picker";

const FORM_ID = "create-board-form";

// `trigger` is the element that opens the dialog, e.g. <Button /> or a tile
export function CreateBoardDialog({ trigger, children }: { trigger: React.ReactElement; children: React.ReactNode }) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(false);

  const form = useForm<CreateBoardInput>({
    resolver: zodResolver(createBoardInput),
    defaultValues: { name: "", color: DEFAULT_BOARD_COLOR },
  });
  const [name, color] = useWatch({ control: form.control, name: ["name", "color"] });

  const { background } = boardPaint(color);

  const createBoard = trpc.boards.create.useMutation({
    onSuccess: async (board) => {
      await utils.boards.list.invalidate();
      toast.success(`Created “${board.name}”`);
      setOpen(false);
      router.push(boardPath(board.id));
    },
  });

  function onOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      form.reset();
      createBoard.reset();
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={trigger}>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New board</DialogTitle>
          <DialogDescription>You&apos;ll be its admin, and can add people once it&apos;s created.</DialogDescription>
        </DialogHeader>

        <div
          aria-hidden
          className={cn("flex h-24 items-end rounded-xl p-3 text-white shadow-inner", background.className)}
          style={background.style}
        >
          <span className="truncate font-heading text-lg font-semibold drop-shadow-sm">{name.trim() || "Board name"}</span>
        </div>

        <form id={FORM_ID} onSubmit={form.handleSubmit((values) => createBoard.mutate(values))} noValidate>
          <FieldGroup>
            {createBoard.error && <ErrorAlert error={createBoard.error} />}
            <FormInput
              control={form.control}
              name="name"
              label="Name"
              placeholder="Product launch"
              autoComplete="off"
              autoFocus
            />
            <Controller
              control={form.control}
              name="color"
              render={({ field }) => (
                <Field>
                  <FieldLabel>Background</FieldLabel>
                  <BoardColorPicker value={field.value} onChange={field.onChange} disabled={createBoard.isPending} />
                </Field>
              )}
            />
          </FieldGroup>
        </form>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <Button type="submit" form={FORM_ID} disabled={createBoard.isPending}>
            {createBoard.isPending && <Spinner />}
            Create board
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
