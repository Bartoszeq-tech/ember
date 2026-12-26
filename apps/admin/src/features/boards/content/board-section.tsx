"use client";

import { useState } from "react";
import { LIST_NAME_MAX_LENGTH, SECTION_NAME_MAX_LENGTH } from "@ember/contracts";
import { useDroppable } from "@dnd-kit/core";
import { horizontalListSortingStrategy, SortableContext } from "@dnd-kit/sortable";
import { ArrowDownIcon, ArrowUpIcon, ChevronRightIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { SectionData } from "@/trpc/types";
import { countCards, isTemp, useBoardContent } from "./board-content-provider";
import { BoardList } from "./board-list";
import { useBoardFilter } from "../filter/board-filter";
import { ConfirmDeleteDialog, plural } from "./confirm-delete-dialog";
import { dndId } from "./dnd";
import { InlineEditor, useEditorFromMenu } from "./inline-editor";
import { EditingTag } from "../live/presence";

const sectionClassName = "rounded-2xl border bg-card/60 p-2 sm:p-3";

function SectionSummary({ section }: { section: SectionData }) {
  return (
    <span className="truncate text-xs text-muted-foreground">
      {plural(section.lists.length, "list")} · {plural(countCards(section.lists), "card")}
    </span>
  );
}

type BoardSectionProps = {
  section: SectionData;
  collapsed: boolean;
  onToggle: () => void;
  // Moves the section one place up (-1) or down (+1); missing at the top or bottom of the board
  onMoveUp?: () => void;
  onMoveDown?: () => void;
};

export function BoardSection({ section, collapsed, onToggle, onMoveUp, onMoveDown }: BoardSectionProps) {
  const { active: filtering } = useBoardFilter();
  const { canEdit, actions } = useBoardContent();
  const [renaming, setRenaming] = useState(false);
  const [addingList, setAddingList] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { fromMenu, menuProps } = useEditorFromMenu();
  const pending = isTemp(section.id);
  const showLists = !collapsed;
  // Dropping a list on the section's empty space appends it to the section
  const row = useDroppable({ id: dndId("row", section.id), data: { type: "row", id: section.id }, disabled: !showLists });

  function remove() {
    if (section.lists.length) {
      setConfirming(true);
    } else {
      void actions.deleteSection(section.id);
    }
  }

  return (
    <section aria-label={section.name} className={cn(sectionClassName, "min-w-0", pending && "opacity-70")}>
      <header className="flex min-h-9 items-center gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? `Expand ${section.name}` : `Collapse ${section.name}`}
        >
          <ChevronRightIcon className={cn("transition-transform", !collapsed && "rotate-90")} />
        </Button>

        {renaming ? (
          <InlineEditor
            className="max-w-sm flex-1 py-1"
            initial={section.name}
            submitLabel="Save"
            editing={`section:${section.id}`}
            maxLength={SECTION_NAME_MAX_LENGTH}
            onSubmit={(name) => void actions.renameSection(section.id, name)}
            onClose={() => setRenaming(false)}
          />
        ) : (
          <div className="flex min-w-0 flex-1 items-baseline gap-3 px-1">
            <h2
              className="truncate font-heading text-base font-semibold"
              onDoubleClick={() => canEdit && !pending && setRenaming(true)}
            >
              {section.name}
            </h2>
            <SectionSummary section={section} />
            <EditingTag target={`section:${section.id}`} className="self-center" />
          </div>
        )}

        {canEdit && !pending && !renaming && (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`${section.name} section actions`} />}>
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48" {...menuProps}>
              <DropdownMenuItem
                onClick={fromMenu(() => {
                  if (collapsed) onToggle();
                  setAddingList(true);
                })}
              >
                <PlusIcon /> Add list
              </DropdownMenuItem>
              <DropdownMenuItem onClick={fromMenu(() => setRenaming(true))}>
                <PencilIcon /> Rename section
              </DropdownMenuItem>
              {(onMoveUp || onMoveDown) && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem disabled={!onMoveUp} onClick={onMoveUp}>
                    <ArrowUpIcon /> Move up
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled={!onMoveDown} onClick={onMoveDown}>
                    <ArrowDownIcon /> Move down
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={remove}>
                <Trash2Icon /> Delete section
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </header>

      {showLists && (
        <SortableContext items={section.lists.map((list) => dndId("list", list.id))} strategy={horizontalListSortingStrategy}>
          <ul
            ref={row.setNodeRef}
            className={cn(
              "mt-2 flex min-h-24 items-start gap-3 overflow-x-auto rounded-xl pb-1 transition-colors",
              row.isOver && "bg-primary/5",
            )}
          >
            {section.lists.map((list) => (
              <BoardList key={list.id} list={list} />
            ))}
            {canEdit && !pending && !filtering && (
              <li className="w-72 shrink-0">
                {addingList ? (
                  <InlineEditor
                    className="rounded-xl bg-muted/80 p-2 dark:bg-muted/50"
                    keepOpen
                    placeholder="List name…"
                    submitLabel="Add list"
                    maxLength={LIST_NAME_MAX_LENGTH}
                    onSubmit={(name) => void actions.createList(section.id, name)}
                    onClose={() => setAddingList(false)}
                  />
                ) : (
                  <Button
                    variant="outline"
                    className="h-11 w-full justify-start border-dashed text-muted-foreground"
                    onClick={() => setAddingList(true)}
                  >
                    <PlusIcon /> Add a list
                  </Button>
                )}
              </li>
            )}
            {!canEdit && section.lists.length === 0 && (
              <li className="self-center px-2 text-sm text-muted-foreground">No lists in this section yet.</li>
            )}
          </ul>
        </SortableContext>
      )}

      <ConfirmDeleteDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete “${section.name}”?`}
        description={`Its ${plural(section.lists.length, "list")} and ${plural(countCards(section.lists), "card")} will be deleted too. This can't be undone.`}
        confirmLabel="Delete section"
        onConfirm={() => void actions.deleteSection(section.id)}
      />
    </section>
  );
}
