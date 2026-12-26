"use client";

import { useState } from "react";
import {
  CHECKLIST_ITEM_MAX_LENGTH,
  CHECKLIST_MAX_ITEMS,
  CHECKLIST_NAME_MAX_LENGTH,
  MAX_CHECKLISTS,
  type CardFeatureValue,
} from "@ember/contracts";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  EyeOffIcon,
  ListChecksIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  SquareArrowOutUpRightIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useBoardContent } from "../content/board-content-provider";
import { InlineEditor, useEditorFromMenu } from "../content/inline-editor";
import { EditingTag } from "../live/presence";
import { localId } from "./colors";
import { FaceBadge } from "./face-badge";
import { defineCardFeatureUI } from "./types";

type Lists = CardFeatureValue<"checklist">["lists"];
type Checklist = Lists[number];
type Item = Checklist["items"][number];

function Progress({ items }: { items: Item[] }) {
  const done = items.filter((item) => item.done).length;
  const percent = items.length ? Math.round((done / items.length) * 100) : 0;
  return (
    <div className="flex items-center gap-2.5">
      <span className="w-9 text-xs text-muted-foreground tabular-nums">{percent}%</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full transition-all", percent === 100 ? "bg-emerald-500" : "bg-primary")} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

function ChecklistItem({
  item,
  canEdit,
  onChange,
  onDelete,
  onConvert,
}: {
  item: Item;
  canEdit: boolean;
  onChange: (item: Item) => void;
  onDelete: () => void;
  onConvert: () => void;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <li className="group/item flex items-start gap-2.5 rounded-md px-1 py-1 hover:bg-muted/50">
      <Checkbox
        className="mt-0.5"
        checked={item.done}
        disabled={!canEdit}
        aria-label={item.text}
        onCheckedChange={(done) => onChange({ ...item, done: done === true })}
      />
      {editing ? (
        <InlineEditor
          className="flex-1"
          initial={item.text}
          multiline
          submitLabel="Save item"
          editing={`checklist:${item.id}`}
          maxLength={CHECKLIST_ITEM_MAX_LENGTH}
          fieldClassName="min-h-9"
          onSubmit={(text) => onChange({ ...item, text })}
          onClose={() => setEditing(false)}
        />
      ) : (
        <>
          <span
            onClick={() => canEdit && setEditing(true)}
            className={cn("flex-1 text-sm wrap-anywhere", canEdit && "cursor-text", item.done && "text-muted-foreground line-through")}
          >
            {item.text}
          </span>
          <EditingTag target={`checklist:${item.id}`} compact className="max-w-40" />
          {canEdit && (
            <span className="flex opacity-0 group-hover/item:opacity-100 focus-within:opacity-100">
              <Button variant="ghost" size="icon-xs" aria-label={`Turn ${item.text} into a card`} title="Turn into a card" onClick={onConvert}>
                <SquareArrowOutUpRightIcon />
              </Button>
              <Button variant="ghost" size="icon-xs" aria-label={`Delete ${item.text}`} title="Delete item" onClick={onDelete}>
                <XIcon />
              </Button>
            </span>
          )}
        </>
      )}
    </li>
  );
}

function ChecklistBlock({
  list,
  index,
  count,
  canEdit,
  startAdding,
  listId,
  onChange,
  onDelete,
  onMove,
  onDiscard,
}: {
  list: Checklist;
  index: number;
  count: number;
  canEdit: boolean;
  startAdding: boolean;
  listId: string;
  onChange: (list: Checklist) => void;
  onDelete: () => void;
  onMove: (offset: number) => void;
  onDiscard: () => void;
}) {
  const { actions } = useBoardContent();
  const [adding, setAdding] = useState(startAdding);
  const [renaming, setRenaming] = useState(false);
  const [hideDone, setHideDone] = useState(false);
  const { fromMenu, menuProps } = useEditorFromMenu();
  const items = list.items;
  const shown = hideDone ? items.filter((item) => !item.done) : items;
  const hidden = items.length - shown.length;

  return (
    <div className="grid gap-1.5">
      <div className="group/list flex min-h-7 items-center gap-1">
        {renaming ? (
          <InlineEditor
            className="flex-1"
            initial={list.name}
            submitLabel="Rename checklist"
            editing={`checklist:${list.id}`}
            maxLength={CHECKLIST_NAME_MAX_LENGTH}
            onSubmit={(name) => onChange({ ...list, name })}
            onClose={() => setRenaming(false)}
          />
        ) : (
          <h4
            onClick={() => canEdit && setRenaming(true)}
            className={cn("min-w-0 flex-1 truncate text-sm font-semibold", canEdit && "cursor-text")}
            title={list.name}
          >
            {list.name}
            <span className="ml-2 text-xs font-normal text-muted-foreground tabular-nums">
              {items.filter((item) => item.done).length}/{items.length}
            </span>
          </h4>
        )}
        {!renaming && (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-xs" aria-label={`${list.name} options`} />}>
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52" {...menuProps}>
              <DropdownMenuItem onClick={() => setHideDone((value) => !value)}>
                <EyeOffIcon /> {hideDone ? "Show checked items" : "Hide checked items"}
              </DropdownMenuItem>
              {canEdit && (
                <>
                  <DropdownMenuItem onClick={fromMenu(() => setRenaming(true))}>
                    <PencilIcon /> Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled={index === 0} onClick={() => onMove(-1)}>
                    <ArrowUpIcon /> Move up
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled={index === count - 1} onClick={() => onMove(1)}>
                    <ArrowDownIcon /> Move down
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={onDelete}>
                    <Trash2Icon /> Delete checklist
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {items.length > 0 && <Progress items={items} />}
      <ul className="grid">
        {shown.map((item) => (
          <ChecklistItem
            key={item.id}
            item={item}
            canEdit={canEdit}
            onChange={(changed) => onChange({ ...list, items: items.map((entry) => (entry.id === changed.id ? changed : entry)) })}
            onDelete={() => onChange({ ...list, items: items.filter((entry) => entry.id !== item.id) })}
            onConvert={() => {
              void actions.createCard(listId, item.text.slice(0, 200));
              onChange({ ...list, items: items.filter((entry) => entry.id !== item.id) });
            }}
          />
        ))}
      </ul>
      {hidden > 0 && (
        <button type="button" className="justify-self-start px-1 text-xs text-muted-foreground hover:underline" onClick={() => setHideDone(false)}>
          {hidden} checked {hidden === 1 ? "item" : "items"} hidden
        </button>
      )}
      {canEdit &&
        items.length < CHECKLIST_MAX_ITEMS &&
        (adding ? (
          <InlineEditor
            keepOpen
            placeholder="Add an item…"
            submitLabel="Add item"
            editing="checklist"
            maxLength={CHECKLIST_ITEM_MAX_LENGTH}
            onSubmit={(text) => onChange({ ...list, items: [...items, { id: localId(), text, done: false }] })}
            onClose={() => {
              setAdding(false);
              onDiscard();
            }}
          />
        ) : (
          <Button variant="ghost" size="sm" className="justify-self-start text-muted-foreground" onClick={() => setAdding(true)}>
            <PlusIcon /> Add an item
          </Button>
        ))}
    </div>
  );
}

export const checklistUI = defineCardFeatureUI<"checklist">({
  label: "Checklists",
  icon: ListChecksIcon,
  description: "Named lists of steps to tick off, with progress",
  keywords: ["checklist", "todo", "tasks", "steps", "subtasks", "items"],
  Face: ({ face }) => (
    <FaceBadge
      icon={ListChecksIcon}
      label={`${face.done} of ${face.total} items done`}
      className={cn(face.done === face.total && "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300")}
    >
      {face.done}/{face.total}
    </FaceBadge>
  ),
  Section: function ChecklistSection({ value, card, canEdit, save, remove, discard }) {
    // A card being given its first checklist starts with one called "Checklist"
    const [draft] = useState<Checklist>(() => ({ id: localId(), name: "Checklist", items: [] }));
    const lists = value?.lists ?? [draft];
    const [addingList, setAddingList] = useState(false);
    const [fresh, setFresh] = useState<string | null>(value === null ? draft.id : null);

    const update = (next: Lists) => {
      // Empty checklists are kept while they're being filled, but a card with none left drops the feature
      if (next.length) save({ lists: next });
      else remove();
    };

    return (
      <div className="grid gap-4">
        {lists.map((list, index) => (
          <ChecklistBlock
            key={list.id}
            list={list}
            index={index}
            count={lists.length}
            canEdit={canEdit}
            listId={card.listId}
            startAdding={fresh === list.id}
            onChange={(changed) => update(value ? lists.map((entry) => (entry.id === changed.id ? changed : entry)) : [changed])}
            onDelete={() => update(lists.filter((entry) => entry.id !== list.id))}
            onMove={(offset) => {
              const next = [...lists];
              next.splice(index, 1);
              next.splice(index + offset, 0, list);
              update(next);
            }}
            onDiscard={() => {
              setFresh(null);
              if (value === null) discard();
            }}
          />
        ))}
        {canEdit &&
          value !== null &&
          lists.length < MAX_CHECKLISTS &&
          (addingList ? (
            <InlineEditor
              placeholder="Checklist name…"
              submitLabel="Add checklist"
              editing="checklist"
              maxLength={CHECKLIST_NAME_MAX_LENGTH}
              onSubmit={(name) => {
                const list = { id: localId(), name, items: [] };
                setFresh(list.id);
                update([...lists, list]);
              }}
              onClose={() => setAddingList(false)}
            />
          ) : (
            <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setAddingList(true)}>
              <PlusIcon /> Add a checklist
            </Button>
          ))}
      </div>
    );
  },
});
