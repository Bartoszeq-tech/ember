"use client";

import { useEffect, useState } from "react";
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type Announcements, type UniqueIdentifier } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDownIcon, ArrowUpIcon, GripVerticalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Whether something in a settings list is being dragged. Escape then cancels the drag, and shouldn't also close the dialog. */
export const isSorting = () => document.querySelector("[data-sorting]") !== null;

const DRAG_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Escape"]);

// Dialogs keep these keys to themselves, but dnd-kit listens for them on the document. During a drag they go there directly
function useDragKeys(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const forward = (event: KeyboardEvent) => {
      if (event.target === document || !DRAG_KEYS.has(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      document.dispatchEvent(new KeyboardEvent("keydown", { key: event.key, code: event.code, bubbles: true, cancelable: true }));
    };
    window.addEventListener("keydown", forward, true);
    return () => window.removeEventListener("keydown", forward, true);
  }, [active]);
}

type SortableListProps<T> = {
  items: T[];
  nameOf: (item: T) => string;
  onReorder: (items: T[]) => void;
  className?: string;
  // Rows above the items that aren't part of the order
  before?: React.ReactNode;
  children: (item: T, index: number) => React.ReactNode;
};

/** A vertical list whose rows (SortableRow) can be dragged into another order, with the mouse, touch or keyboard. */
export function SortableList<T extends { id: string }>({ items, nameOf, onReorder, className, before, children }: SortableListProps<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 3 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const [sorting, setSorting] = useState(false);
  useDragKeys(sorting);
  // The dropped order, shown until the saved one arrives, so the row doesn't jump back for a moment
  const [dropped, setDropped] = useState<T[] | null>(null);
  useEffect(() => setDropped(null), [items]);
  const shown = dropped ?? items;

  const indexOf = (id: UniqueIdentifier) => shown.findIndex((item) => item.id === id);
  const name = (id: UniqueIdentifier) => {
    const item = shown[indexOf(id)];
    return item ? nameOf(item) : "Item";
  };
  const position = (id: UniqueIdentifier) => `position ${indexOf(id) + 1} of ${shown.length}`;
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${name(active.id)}, ${position(active.id)}.`,
    onDragOver: ({ active, over }) => over ? `${name(active.id)} is over ${position(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) => `${name(active.id)} was dropped${over ? ` at ${position(over.id)}` : ""}.`,
    onDragCancel: ({ active }) => `${name(active.id)} was put back.`,
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      accessibility={{ announcements }}
      onDragStart={() => setSorting(true)}
      onDragCancel={() => setSorting(false)}
      onDragEnd={({ active, over }) => {
        setSorting(false);
        if (!over || active.id === over.id) return;
        const [from, to] = [indexOf(active.id), indexOf(over.id)];
        // Someone else may have deleted either one during the drag
        if (from === -1 || to === -1) return;
        const next = arrayMove(shown, from, to);
        setDropped(next);
        onReorder(next);
      }}
    >
      <SortableContext items={shown} strategy={verticalListSortingStrategy}>
        <ul className={className} data-sorting={sorting || undefined}>
          {before}
          {shown.map(children)}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

export function SortableRow({ id, name, disabled, className, children }: { id: string; name: string; disabled?: boolean; className?: string; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });
  return (
    <li
      ref={setNodeRef}
      // Rows only move up and down
      style={{ transform: CSS.Translate.toString(transform && { ...transform, x: 0 }), transition }}
      className={cn(className, isDragging && "relative z-1 bg-popover shadow-md")}
    >
      {!disabled && (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${name}`}
          title="Drag to reorder"
          className="flex h-7 w-5 shrink-0 cursor-grab touch-none items-center justify-center rounded text-muted-foreground/60 outline-none hover:text-foreground focus-visible:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing"
        >
          <GripVerticalIcon className="size-4" />
        </button>
      )}
      {children}
    </li>
  );
}

// One step up or down, for small changes
export function MoveButtons<T>({ items, index, name, onReorder }: { items: T[]; index: number; name: string; onReorder: (items: T[]) => void }) {
  return (
    <>
      <Button variant="ghost" size="icon-xs" aria-label={`Move ${name} up`} title="Move up" disabled={index === 0} onClick={() => onReorder(arrayMove(items, index, index - 1))}>
        <ArrowUpIcon />
      </Button>
      <Button variant="ghost" size="icon-xs" aria-label={`Move ${name} down`} title="Move down" disabled={index === items.length - 1} onClick={() => onReorder(arrayMove(items, index, index + 1))}>
        <ArrowDownIcon />
      </Button>
    </>
  );
}
