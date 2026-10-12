"use client";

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
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { RoleRow } from "./role-editor";

type DeleteRoleDialogProps = {
  role: RoleRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Runs after the role is gone, e.g. to leave its edit page
  onDeleted?: () => void;
};

export function DeleteRoleDialog({ role, open, onOpenChange, onDeleted }: DeleteRoleDialogProps) {
  const utils = trpc.useUtils();
  const deleteRole = trpc.roles.delete.useMutation({
    onSuccess: async () => {
      await Promise.all([utils.roles.list.invalidate(), utils.users.list.invalidate()]);
      toast.success(`Deleted “${role?.name}”`);
      onOpenChange(false);
      onDeleted?.();
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not delete the role")),
  });

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{role?.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {role?.memberCount
              ? `${role.memberCount} ${role.memberCount === 1 ? "user loses" : "users lose"} this role everywhere it was assigned. This can't be undone.`
              : "Nobody holds this role. This can't be undone."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={deleteRole.isPending}
            onClick={() => role && deleteRole.mutate({ id: role.id })}
          >
            {deleteRole.isPending && <Spinner />}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
