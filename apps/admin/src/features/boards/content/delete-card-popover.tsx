"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { useBoardContent } from "./board-content-provider";

type DeleteCardPopoverProps = {
  card: { id: string; title: string; archivedAt: string | null };
  onDeleted?: () => void;
} & (
  | // The button that opens it
  { trigger: React.ReactElement }
  // Or, when it's opened from elsewhere (a menu item), the element it points at
  | { anchor: React.RefObject<HTMLElement | null>; open: boolean; onOpenChange: (open: boolean) => void }
);

// Asked before a card is deleted for good, on the board or in the archive, right next to what was clicked
export function DeleteCardPopover({ card, onDeleted, ...props }: DeleteCardPopoverProps) {
  const { actions } = useBoardContent();
  const [ownOpen, setOwnOpen] = useState(false);
  const { open, onOpenChange } = "trigger" in props ? { open: ownOpen, onOpenChange: setOwnOpen } : props;

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      {"trigger" in props && <PopoverTrigger render={props.trigger} />}
      <PopoverContent align="end" anchor={"anchor" in props ? props.anchor : undefined} className="grid w-72 gap-3 p-3">
        <div className="grid gap-1">
          <PopoverTitle className="text-sm font-semibold text-foreground">Delete this card?</PopoverTitle>
          <PopoverDescription>
            <span className="font-medium wrap-anywhere text-foreground">{card.title.length > 80 ? `${card.title.slice(0, 80)}…` : card.title}</span> and
            everything on it will be gone for good.{!card.archivedAt && " Archive it instead to be able to bring it back."}
          </PopoverDescription>
        </div>
        <div className="flex justify-end gap-1.5">
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              onOpenChange(false);
              void actions.deleteCard(card.id);
              onDeleted?.();
            }}
          >
            Delete card
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
