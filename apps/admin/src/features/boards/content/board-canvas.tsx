"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SECTION_NAME_MAX_LENGTH } from "@ember/contracts";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { LayoutListIcon, PlusIcon, SearchXIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/trpc/client";
import type { BoardContent } from "@/trpc/types";
import { useBoardFilter } from "../filter/board-filter";
import { CardPreview } from "./board-card";
import { findCard, findList, isTemp, useBoardContent } from "./board-content-provider";
import { ListPreview } from "./board-list";
import { BoardSection } from "./board-section";
import { boardCollisions, dragData, isAfter, type DragData } from "./dnd";
import { InlineEditor } from "./inline-editor";

// ---- Moving items inside a board snapshot -------------------------------------------------------------

// Moves a card into another list while it's dragged across lists; reordering within a list happens on drop
function moveCardAcross(data: BoardContent, cardId: string, over: DragData, after: boolean): BoardContent {
  const from = findCard(data, cardId);
  if (!from) return data;

  let toListId: string;
  let index: number;
  if (over.type === "card") {
    const target = findCard(data, over.id);
    if (!target) return data;
    toListId = target.list.id;
    index = target.index + (after ? 1 : 0);
  } else {
    const target = findList(data, over.id);
    if (!target) return data;
    toListId = target.list.id;
    index = target.list.cards.length;
  }
  if (toListId === from.list.id) return data;

  const card = from.list.cards[from.index]!;
  return {
    sections: data.sections.map((section) => ({
      ...section,
      lists: section.lists.map((list) => {
        if (list.id === from.list.id) return { ...list, cards: list.cards.filter((item) => item.id !== cardId) };
        if (list.id === toListId) return { ...list, cards: [...list.cards.slice(0, index), card, ...list.cards.slice(index)] };
        return list;
      }),
    })),
  };
}

// Same for lists dragged into another section
function moveListAcross(data: BoardContent, listId: string, over: DragData, after: boolean): BoardContent {
  const from = findList(data, listId);
  if (!from) return data;

  let toSectionId: string;
  let index: number;
  if (over.type === "list") {
    const target = findList(data, over.id);
    if (!target) return data;
    toSectionId = target.section.id;
    index = target.index + (after ? 1 : 0);
  } else {
    const target = data.sections.find((section) => section.id === over.id);
    if (!target) return data;
    toSectionId = target.id;
    index = target.lists.length;
  }
  if (toSectionId === from.section.id) return data;

  return {
    sections: data.sections.map((section) => {
      if (section.id === from.section.id) return { ...section, lists: section.lists.filter((list) => list.id !== listId) };
      if (section.id === toSectionId) return { ...section, lists: [...section.lists.slice(0, index), from.list, ...section.lists.slice(index)] };
      return section;
    }),
  };
}

// Reorders within the same container once the item is dropped
function reorderOnDrop(data: BoardContent, active: DragData, over: DragData): BoardContent {
  if (active.type === "card" && over.type === "card") {
    const from = findCard(data, active.id);
    const to = findCard(data, over.id);
    if (!from || !to || from.list.id !== to.list.id) return data;
    return {
      sections: data.sections.map((section) => ({
        ...section,
        lists: section.lists.map((list) => (list.id === from.list.id ? { ...list, cards: arrayMove(list.cards, from.index, to.index) } : list)),
      })),
    };
  }
  if (active.type === "list" && over.type === "list") {
    const from = findList(data, active.id);
    const to = findList(data, over.id);
    if (!from || !to || from.section.id !== to.section.id) return data;
    return {
      sections: data.sections.map((section) =>
        section.id === from.section.id ? { ...section, lists: arrayMove(section.lists, from.index, to.index) } : section,
      ),
    };
  }
  return data;
}

// ---- Collapsed sections, remembered per browser --------------------------------------------------------

const COLLAPSED_KEY = "ember:collapsed-sections";

function useCollapsedSections() {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? "[]") as string[]);
    } catch {
      return new Set();
    }
  });
  const toggle = useCallback((id: string) => {
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (!next.delete(id)) next.add(id);
      try {
        localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...next]));
      } catch {
        // Storage can be full or disabled; collapsing still works for this visit
      }
      return next;
    });
  }, []);
  return { collapsed, toggle };
}

// ---- Canvas ------------------------------------------------------------------------------------------

function AddSection({ prominent }: { prominent?: boolean }) {
  const { actions } = useBoardContent();
  const [adding, setAdding] = useState(false);

  if (adding) {
    return (
      <InlineEditor
        className="max-w-sm rounded-2xl border bg-card/60 p-3"
        keepOpen
        placeholder="Section name, e.g. Backlog"
        submitLabel="Add section"
        maxLength={SECTION_NAME_MAX_LENGTH}
        onSubmit={(name) => void actions.createSection(name)}
        onClose={() => setAdding(false)}
      />
    );
  }
  return (
    <Button variant={prominent ? "default" : "outline"} className={prominent ? undefined : "self-start border-dashed"} onClick={() => setAdding(true)}>
      <PlusIcon /> Add a section
    </Button>
  );
}

export function BoardCanvas() {
  const { boardId, canEdit, actions } = useBoardContent();
  const content = trpc.boards.content.useQuery({ id: boardId });
  const { collapsed, toggle } = useCollapsedSections();
  const { active: filtering, matches, clear } = useBoardFilter();

  // While dragging, the board is drawn from this local copy, so live refreshes can't move things mid-drag
  const [draft, setDraft] = useState<BoardContent | null>(null);
  const [active, setActive] = useState<DragData | null>(null);
  const dragging = useRef(false);

  // After a drop, the copy is kept until the saved order reaches the cache, so nothing flickers back
  useEffect(() => {
    if (!dragging.current) setDraft(null);
  }, [content.data]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      // Enter is left free to edit a focused card
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    }),
  );

  if (content.error) {
    return <ErrorAlert error={content.error} />;
  }
  if (!content.data) {
    return (
      <div className="grid gap-4">
        {[0, 1].map((index) => (
          <Skeleton key={index} className="h-56 rounded-2xl" />
        ))}
      </div>
    );
  }

  const data = content.data;
  // While filtering, only matching cards show, and lists and sections without any are hidden
  const view = filtering
    ? {
        sections: data.sections.flatMap((section) => {
          const lists = section.lists.flatMap((list) => {
            const cards = list.cards.filter((card) => matches(card, { list: list.name, section: section.name }));
            return cards.length ? [{ ...list, cards }] : [];
          });
          return lists.length ? [{ ...section, lists }] : [];
        }),
      }
    : (draft ?? data);

  function onDragStart({ active: item }: DragStartEvent) {
    dragging.current = true;
    setActive(dragData(item));
    setDraft(data);
  }

  function onDragOver({ active: item, over }: DragOverEvent) {
    const moving = dragData(item);
    const target = dragData(over);
    if (!moving || !target || !over || moving.id === target.id) return;
    if (moving.type === "card") {
      setDraft((current) => current && moveCardAcross(current, moving.id, target, isAfter(item, over, "y")));
    } else if (moving.type === "list") {
      setDraft((current) => current && moveListAcross(current, moving.id, target, isAfter(item, over, "x")));
    }
  }

  function finish() {
    dragging.current = false;
    setActive(null);
  }

  function onDragEnd({ active: item, over }: DragEndEvent) {
    const moving = dragData(item);
    const target = dragData(over);
    finish();
    if (!moving || !draft) {
      setDraft(null);
      return;
    }
    const next = target ? reorderOnDrop(draft, moving, target) : draft;

    if (moving.type === "card") {
      const before = findCard(data, moving.id);
      const after = findCard(next, moving.id);
      if (before && after && (before.list.id !== after.list.id || before.index !== after.index)) {
        setDraft(next);
        void actions.moveCard(moving.id, after.list.id, after.index, next);
        return;
      }
    } else if (moving.type === "list") {
      const before = findList(data, moving.id);
      const after = findList(next, moving.id);
      if (before && after && (before.section.id !== after.section.id || before.index !== after.index)) {
        setDraft(next);
        void actions.moveList(moving.id, after.section.id, after.index, next);
        return;
      }
    }
    setDraft(null);
  }

  function onDragCancel() {
    finish();
    setDraft(null);
  }

  const overlay = (() => {
    if (!active) return null;
    if (active.type === "card") {
      const found = findCard(view, active.id);
      return found ? <CardPreview card={found.list.cards[found.index]!} /> : null;
    }
    const found = findList(view, active.id);
    return found ? <ListPreview list={found.list} /> : null;
  })();

  if (filtering && view.sections.length === 0) {
    return (
      <Empty className="flex-1 border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchXIcon />
          </EmptyMedia>
          <EmptyTitle>No cards match</EmptyTitle>
          <EmptyDescription>Try other words or fewer filters.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={clear}>
            Clear the filter
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  if (view.sections.length === 0) {
    return (
      <Empty className="flex-1 border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <LayoutListIcon />
          </EmptyMedia>
          <EmptyTitle>This board is empty</EmptyTitle>
          <EmptyDescription>
            {canEdit
              ? "Sections group related lists, like Backlog, This sprint, or Done. Add one to get started."
              : "Nobody has added anything to this board yet."}
          </EmptyDescription>
        </EmptyHeader>
        {canEdit && (
          <EmptyContent>
            <AddSection prominent />
          </EmptyContent>
        )}
      </Empty>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={boardCollisions}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <div className="flex min-w-0 flex-col gap-4">
        {view.sections.map((section, index) => {
          const move = (to: number) => () =>
            void actions.moveSection(section.id, to, { sections: arrayMove(view.sections, index, to) });
          const movable = canEdit && !isTemp(section.id) && !filtering;
          return (
            <BoardSection
              key={section.id}
              section={section}
              // Filtering opens every section, so no match is hidden in a collapsed one
              collapsed={!filtering && collapsed.has(section.id)}
              onToggle={() => toggle(section.id)}
              onMoveUp={movable && index > 0 ? move(index - 1) : undefined}
              onMoveDown={movable && index < view.sections.length - 1 ? move(index + 1) : undefined}
            />
          );
        })}
        {canEdit && !filtering && <AddSection />}
      </div>
      <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" }}>{overlay}</DragOverlay>
    </DndContext>
  );
}
