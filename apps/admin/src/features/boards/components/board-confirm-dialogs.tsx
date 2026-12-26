"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Spinner } from "@/components/ui/spinner";
import { boardsPath } from "@/config/navigation";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { BoardDetail } from "@/trpc/types";

type ConfirmProps = {
  board: BoardDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function useLeaveBoardPage() {
  const router = useRouter();
  const utils = trpc.useUtils();
  return async () => {
    router.push(boardsPath);
    await Promise.all([utils.boards.list.invalidate(), utils.boards.others.invalidate()]);
  };
}

export function DeleteBoardDialog({ board, open, onOpenChange }: ConfirmProps) {
  const leavePage = useLeaveBoardPage();
  const deleteBoard = trpc.boards.delete.useMutation({
    onSuccess: async () => {
      toast.success(`Deleted “${board.name}”`);
      onOpenChange(false);
      await leavePage();
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not delete the board")),
  });

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{board.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            The board is removed for all {board.members.length} {board.members.length === 1 ? "member" : "members"}.
            This can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={deleteBoard.isPending}
            onClick={() => deleteBoard.mutate({ id: board.id })}
          >
            {deleteBoard.isPending && <Spinner />}
            Delete board
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function LeaveBoardDialog({ board, meId, open, onOpenChange }: ConfirmProps & { meId: string }) {
  const leavePage = useLeaveBoardPage();
  const leaveBoard = trpc.boards.removeMember.useMutation({
    onSuccess: async () => {
      toast.success(`You left “${board.name}”`);
      onOpenChange(false);
      await leavePage();
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not leave the board")),
  });

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Leave “{board.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            You won&apos;t be able to open it again unless a board admin adds you back.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={leaveBoard.isPending}
            onClick={() => leaveBoard.mutate({ boardId: board.id, userId: meId })}
          >
            {leaveBoard.isPending && <Spinner />}
            Leave board
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
