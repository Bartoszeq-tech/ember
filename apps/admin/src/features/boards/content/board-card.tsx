"use client";

import { useRef } from "react";
import { useDndMonitor } from "@dnd-kit/core";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";
import type { CardData } from "@/trpc/types";
import { CardFaceBadges, CardFacesTop } from "../card-features/card-faces";
import { coverPaint } from "../card-features/cover";
import { useBoardFilter } from "../filter/board-filter";
import { CardActivity } from "../live/presence";
import { isTemp, useBoardContent } from "./board-content-provider";
import { dndId } from "./dnd";
import { DoneToggle } from "./done-toggle";

export const cardClassName =
  "block w-full overflow-hidden rounded-lg bg-card px-3 py-2 text-left text-sm wrap-anywhere whitespace-pre-wrap shadow-xs ring-1 ring-foreground/10";

// Static look of a card, used for the copy that follows the pointer while dragging
export function CardPreview({ card }: { card: CardData }) {
  const cover = coverPaint(card.faces.cover).card;
  return (
    <div className={cn(cardClassName, "w-68 rotate-2 cursor-grabbing shadow-lg ring-primary/40", cover?.className)} style={cover?.style}>
      <CardFront card={card} />
    </div>
  );
}

// Cover, title and badges. The done check shows on done cards, and on hover for people who can change it.
// A full cover shows only the title, like the card's name painted on it
export function CardFront({ card, onDoneChange }: { card: CardData; onDoneChange?: (done: boolean) => void }) {
  const cover = coverPaint(card.faces.cover);
  return (
    <>
      {cover.band && <span aria-hidden className={cn("-mx-3 -mt-2 mb-2 block h-8", cover.band.className)} style={cover.band.style} />}
      {!cover.full && <CardFacesTop faces={card.faces} card={card} />}
      <span className="flex items-start">
        <span
          className={cn(
            "flex w-0 shrink-0 overflow-hidden pt-0.5 transition-[width]",
            (card.done || onDoneChange) && "group-hover/card:w-5 group-focus-within/card:w-5",
            card.done && "w-5",
          )}
        >
          <DoneToggle done={card.done} onChange={onDoneChange} />
        </span>
        <span
          className={cn(
            "min-w-0 flex-1",
            card.done && (cover.full ? "line-through opacity-75" : "text-muted-foreground line-through decoration-muted-foreground/60"),
          )}
        >
          {card.title}
        </span>
      </span>
      {!cover.full && <CardFaceBadges faces={card.faces} card={card} />}
    </>
  );
}

// A card on a list. Clicking it (or Enter) opens its window, where everything about it is edited
export function BoardCard({ card }: { card: CardData }) {
  const { canEdit, openCard, actions } = useBoardContent();
  const pending = isTemp(card.id);
  const cover = coverPaint(card.faces.cover);
  // Positions are counted over all cards, so moving waits until the filter is cleared
  const { active: filtering } = useBoardFilter();

  // Letting go after a drag also fires a click; that one shouldn't open the card
  const dragged = useRef(false);
  const settle = () => setTimeout(() => (dragged.current = false), 0);
  useDndMonitor({ onDragStart: () => (dragged.current = true), onDragEnd: settle, onDragCancel: settle });

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: dndId("card", card.id),
    data: { type: "card", id: card.id },
    disabled: !canEdit || pending || filtering,
  });

  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className="group/card relative">
      <div
        {...attributes}
        {...listeners}
        role="button"
        tabIndex={0}
        aria-roledescription={canEdit ? "Draggable card" : undefined}
        aria-label={canEdit ? `${card.title}. Press Enter to open, Space to move` : `${card.title}. Press Enter to open`}
        aria-disabled={pending || undefined}
        onClick={() => !pending && !dragged.current && openCard(card.id)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !pending) {
            event.preventDefault();
            openCard(card.id);
            return;
          }
          listeners?.onKeyDown?.(event);
        }}
        className={cn(
          cardClassName,
          "cursor-pointer outline-none transition-[box-shadow,opacity] hover:ring-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50",
          cover.card?.className,
          cover.full && "hover:ring-2",
          pending && "cursor-default opacity-60",
          isDragging && "opacity-35",
        )}
        style={cover.card?.style}
      >
        <CardFront card={card} onDoneChange={canEdit && !pending ? (done) => void actions.setCardDone(card.id, done) : undefined} />
      </div>
      <CardActivity cardId={card.id} />
    </li>
  );
}
