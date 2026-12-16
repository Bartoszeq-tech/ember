import {
  closestCorners,
  pointerWithin,
  type Active,
  type CollisionDetection,
  type Over,
} from "@dnd-kit/core";

// What each draggable or drop target is. A "row" is the strip of lists inside a section.
// Sections aren't dragged; they move with "Move up" and "Move down" in their menu
export type DragType = "card" | "list" | "row";
export type DragData = { type: DragType; id: string };

export const dndId = (type: DragType, id: string) => `${type}:${id}`;
export const dragData = (item: Active | Over | null) => (item?.data.current as DragData | undefined) ?? null;

// Which targets each kind of item can be dropped on, most specific first
const TARGETS: Record<DragType, DragType[]> = {
  card: ["card", "list"],
  list: ["list", "row"],
  row: [],
};

/**
 * Cards only collide with cards and lists, lists with lists and section rows.
 * Under the pointer, the most specific target wins (a card over the list it sits in), so dropping onto a
 * card places next to it and dropping onto empty list space appends.
 */
export const boardCollisions: CollisionDetection = (args) => {
  const type = dragData(args.active)?.type;
  if (!type) return [];
  const allowed = TARGETS[type];
  const droppableContainers = args.droppableContainers.filter((container) =>
    allowed.includes((container.data.current as DragData | undefined)?.type as DragType),
  );
  const scoped = { ...args, droppableContainers };

  const under = pointerWithin(scoped);
  if (under.length) {
    const typeOf = (id: string | number) =>
      (droppableContainers.find((container) => container.id === id)?.data.current as DragData | undefined)?.type;
    for (const target of allowed) {
      const match = under.find((collision) => typeOf(collision.id) === target);
      if (match) return [match];
    }
  }
  return closestCorners(scoped);
};

// Whether the dragged item's center is past the middle of the target, along the axis items are laid out on
export function isAfter(active: Active, over: Over, axis: "x" | "y") {
  const rect = active.rect.current.translated;
  if (!rect) return false;
  return axis === "y"
    ? rect.top + rect.height / 2 > over.rect.top + over.rect.height / 2
    : rect.left + rect.width / 2 > over.rect.left + over.rect.width / 2;
}
