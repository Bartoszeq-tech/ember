"use client";

import { useState } from "react";
import { CARD_TITLE_MAX_LENGTH, LIST_NAME_MAX_LENGTH } from "@ember/contracts";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { MoreHorizontalIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { ListData } from "@/trpc/types";
import { BoardCard } from "./board-card";
import { useBoardFilter } from "../filter/board-filter";
import { isTemp, useBoardContent } from "./board-content-provider";
import { ConfirmDeleteDialog, plural } from "./confirm-delete-dialog";
import { dndId } from "./dnd";
import { InlineEditor, useEditorFromMenu } from "./inline-editor";
import { EditingTag } from "../live/presence";

const listClassName = "flex w-72 shrink-0 flex-col rounded-xl bg-muted/80 ring-1 ring-foreground/5 dark:bg-muted/50";

function ListName({ name, count }: { name: string; count: number }) {
  return (
    <span className="flex min-w-0 items-baseline gap-2">
      <span className="truncate text-sm font-semibold">{name}</span>
      <span className="text-xs text-muted-foreground tabular-nums">{count}</span>
    </span>
  );
}

// Static look of a list, used for the copy that follows the pointer while dragging
export function ListPreview({ list }: { list: ListData }) {
  return (
    <div className={cn(listClassName, "rotate-1 cursor-grabbing shadow-xl ring-primary/40")}>
      <div className="px-3 py-2.5">
        <ListName name={list.name} count={list.cards.length} />
      </div>
      <ul className="grid gap-2 px-2 pb-2">
        {list.cards.slice(0, 6).map((card) => (
          <li key={card.id} className="truncate rounded-lg bg-card px-3 py-2 text-sm shadow-xs ring-1 ring-foreground/10">
            {card.title}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BoardList({ list }: { list: ListData }) {
  const { canEdit, actions } = useBoardContent();
  const [renaming, setRenaming] = useState(false);
  const [adding, setAdding] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { fromMenu, menuProps } = useEditorFromMenu();
  const pending = isTemp(list.id);
  const { active: filtering } = useBoardFilter();

  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: dndId("list", list.id),
    data: { type: "list", id: list.id },
    disabled: !canEdit || pending || renaming || filtering,
  });

  function remove() {
    if (list.cards.length) {
      setConfirming(true);
    } else {
      void actions.deleteList(list.id);
    }
  }

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(listClassName, isDragging && "opacity-35", pending && "opacity-70")}
    >
      <div className="flex items-center gap-1 py-1.5 pr-1.5 pl-3">
        {renaming ? (
          <InlineEditor
            className="flex-1 py-1"
            initial={list.name}
            submitLabel="Save"
            editing={`list:${list.id}`}
            maxLength={LIST_NAME_MAX_LENGTH}
            onSubmit={(name) => void actions.renameList(list.id, name)}
            onClose={() => setRenaming(false)}
          />
        ) : (
          <>
            <div
              ref={setActivatorNodeRef}
              {...attributes}
              {...listeners}
              aria-roledescription={canEdit && !filtering ? "Draggable list" : undefined}
              aria-label={canEdit ? `${list.name} list. Press Space to move` : undefined}
              onDoubleClick={() => canEdit && !pending && setRenaming(true)}
              className={cn(
                "min-w-0 flex-1 rounded-md py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                canEdit && !filtering && "cursor-grab active:cursor-grabbing",
              )}
            >
              <ListName name={list.name} count={list.cards.length} />
            </div>
            <EditingTag target={`list:${list.id}`} compact className="max-w-28" />
            {canEdit && !pending && (
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`${list.name} list actions`} />}>
                  <MoreHorizontalIcon />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44" {...menuProps}>
                  <DropdownMenuItem onClick={fromMenu(() => setAdding(true))}>
                    <PlusIcon /> Add card
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={fromMenu(() => setRenaming(true))}>
                    <PencilIcon /> Rename list
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={remove}>
                    <Trash2Icon /> Delete list
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </>
        )}
      </div>

      <SortableContext items={list.cards.map((card) => dndId("card", card.id))} strategy={verticalListSortingStrategy}>
        <ul className={cn("grid min-h-2 grid-cols-1 gap-2 px-2", (list.cards.length > 0 || adding) && "pb-2")}>
          {list.cards.map((card) => (
            <BoardCard key={card.id} card={card} />
          ))}
        </ul>
      </SortableContext>

      {canEdit &&
        !pending &&
        (adding ? (
          <InlineEditor
            className="px-2 pb-2"
            multiline
            keepOpen
            placeholder="Enter a title for this card…"
            submitLabel="Add card"
            maxLength={CARD_TITLE_MAX_LENGTH}
            onSubmit={(title) => void actions.createCard(list.id, title)}
            onClose={() => setAdding(false)}
          />
        ) : (
          <div className="px-2 pb-2">
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-muted-foreground hover:bg-foreground/5"
              onClick={() => setAdding(true)}
            >
              <PlusIcon /> Add a card
            </Button>
          </div>
        ))}

      <ConfirmDeleteDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete “${list.name}”?`}
        description={`Its ${plural(list.cards.length, "card")} will be deleted too. This can't be undone.`}
        confirmLabel="Delete list"
        onConfirm={() => void actions.deleteList(list.id)}
      />
    </li>
  );
}
