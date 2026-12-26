"use client";

import { useBoardContent } from "./board-content-provider";
import { ConfirmDeleteDialog } from "./confirm-delete-dialog";

// Asked before a card is deleted for good, on the board or in the archive
export function DeleteCardDialog({
  card,
  onOpenChange,
  onDeleted,
}: {
  card: { id: string; title: string; archivedAt: string | null } | null;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}) {
  const { actions } = useBoardContent();
  return (
    <ConfirmDeleteDialog
      open={card !== null}
      onOpenChange={onOpenChange}
      title={`Delete “${card?.title ?? ""}”?`}
      description={`The card and everything on it will be deleted. This can't be undone.${card && !card.archivedAt ? " To be able to bring it back later, archive it instead." : ""}`}
      confirmLabel="Delete card"
      onConfirm={() => {
        if (!card) return;
        void actions.deleteCard(card.id);
        onDeleted?.();
      }}
    />
  );
}
