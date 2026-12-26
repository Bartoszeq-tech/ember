"use client";

import { useMemo, useState } from "react";
import { LABEL_COLORS, LABEL_NAME_MAX_LENGTH, MAX_LABELS_PER_BOARD, type CardFeatureSettings, type LabelColor } from "@ember/contracts";
import { ChevronRightIcon, PlusIcon, SearchIcon, TagIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { plural } from "../content/confirm-delete-dialog";
import { useBoardCardFaces, useFeatureSettings } from "../content/use-board-data";
import { labelPaint, localId } from "./colors";
import { ColorPicker, LabelChip } from "./labels";
import { ConfirmDeleteButton, settingsListClassName } from "./settings-parts";
import { MoveButtons, SortableList, SortableRow } from "./sortable-list";

type Label = CardFeatureSettings<"labels">["labels"][number];

// Searching only helps once the list is longer than a glance
const SEARCH_FROM = 8;

// How many cards carry each label
function useLabelUsage() {
  const faces = useBoardCardFaces();
  return useMemo(() => {
    const counts = new Map<string, number>();
    for (const face of faces) {
      for (const id of face.labels ?? []) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return counts;
  }, [faces]);
}

function LabelEditor({
  initial,
  used,
  onSave,
  onDelete,
  onCancel,
}: {
  initial: Label;
  used: number;
  onSave: (label: Label) => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial.name);
  const [color, setColor] = useState<LabelColor>(initial.color);
  const preview = { ...initial, name: name.trim(), color };

  return (
    <form
      className="grid gap-3 bg-muted/30 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(preview);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          // Closes the editor, not the dialog around it
          event.preventDefault();
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-28 shrink-0 items-center justify-center rounded-lg bg-background ring-1 ring-foreground/10">
          <LabelChip label={preview} className="max-w-24" />
        </div>
        <Input
          autoFocus
          value={name}
          maxLength={LABEL_NAME_MAX_LENGTH}
          placeholder="Name (optional, the colour alone works too)"
          aria-label="Label name"
          className="h-9"
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <ColorPicker value={color} onChange={setColor} className="grid-cols-10" />
      <div className="flex items-center gap-1.5">
        {onDelete && (
          <ConfirmDeleteButton label={used ? `Delete, used on ${plural(used, "card")}` : "Delete label"} onConfirm={onDelete} />
        )}
        <Button type="button" size="sm" variant="ghost" className="ml-auto" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm">
          {onDelete ? "Save" : "Create label"}
        </Button>
      </div>
    </form>
  );
}

export function LabelsSettings({ canEdit }: { canEdit: boolean }) {
  const [settings, saveSettings] = useFeatureSettings("labels");
  const labels = settings?.labels ?? [];
  const usage = useLabelUsage();
  const [query, setQuery] = useState("");
  // The label being edited, or a new one being made (not in `labels` yet)
  const [editing, setEditing] = useState<Label | null>(null);
  const creating = editing !== null && !labels.some((label) => label.id === editing.id);
  const full = labels.length >= MAX_LABELS_PER_BOARD;

  const needle = query.trim().toLowerCase();
  const shown = labels.filter((label) => label.name.toLowerCase().includes(needle) || labelPaint(label.color).label.toLowerCase().includes(needle));

  // Dragging among search results would leave it unclear where the label ends up between the hidden ones
  const sortable = canEdit && !needle && labels.length > 1;
  const nameOf = (label: Label) => `${label.name || labelPaint(label.color).label} label`;
  const reorder = (next: Label[]) => saveSettings({ labels: next });

  function save(label: Label) {
    saveSettings({ labels: creating ? [...labels, label] : labels.map((entry) => (entry.id === label.id ? label : entry)) });
    setEditing(null);
  }
  function remove(id: string) {
    saveSettings({ labels: labels.filter((entry) => entry.id !== id) });
    setEditing(null);
  }
  // Starts a new label, named after the search when there is one, in the first colour not used yet
  function startNew() {
    const usedColors = new Set(labels.map((label) => label.color));
    const color = LABEL_COLORS.find((entry) => !usedColors.has(entry)) ?? "blue";
    setEditing({ id: localId(), name: query.trim(), color });
    setQuery("");
  }

  if (labels.length === 0 && !creating) {
    return (
      <Empty className="rounded-xl border border-dashed py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <TagIcon />
          </EmptyMedia>
          <EmptyTitle>No labels yet</EmptyTitle>
          <EmptyDescription>Labels are coloured tags for grouping cards and spotting them at a glance, like Bug, Design or Urgent.</EmptyDescription>
        </EmptyHeader>
        {canEdit && (
          <EmptyContent>
            <Button size="sm" onClick={startNew}>
              <PlusIcon /> Create a label
            </Button>
          </EmptyContent>
        )}
      </Empty>
    );
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-2">
        {labels.length >= SEARCH_FROM ? (
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search labels…" aria-label="Search labels" className="h-8 pl-8" />
          </div>
        ) : (
          <span className="flex-1 text-xs text-muted-foreground tabular-nums">{plural(labels.length, "label")}</span>
        )}
        {canEdit && (
          <Button size="sm" disabled={full || creating} title={full ? `A board can have up to ${MAX_LABELS_PER_BOARD} labels` : undefined} onClick={startNew}>
            <PlusIcon /> {needle ? `Create “${query.trim()}”` : "New label"}
          </Button>
        )}
      </div>

      <SortableList
        items={needle ? shown : labels}
        nameOf={nameOf}
        onReorder={reorder}
        className={settingsListClassName}
        before={
          <>
            {creating && editing && (
              <li>
                <LabelEditor initial={editing} used={0} onSave={save} onCancel={() => setEditing(null)} />
              </li>
            )}
            {shown.length === 0 && !creating && <li className="px-3 py-6 text-center text-sm text-muted-foreground">No labels match “{query.trim()}”.</li>}
          </>
        }
      >
        {(label, index) => {
          const used = usage.get(label.id) ?? 0;
          if (editing?.id === label.id) {
            return (
              <li key={label.id}>
                <LabelEditor initial={label} used={used} onSave={save} onDelete={() => remove(label.id)} onCancel={() => setEditing(null)} />
              </li>
            );
          }
          const content = (
            <>
              <span className="flex w-28 shrink-0">
                <LabelChip label={label} className="max-w-full" />
              </span>
              <span className={cn("min-w-0 flex-1 truncate text-sm", !label.name && "text-muted-foreground italic")}>
                {label.name || "No name"}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{used ? plural(used, "card") : "Unused"}</span>
            </>
          );
          return (
            <SortableRow
              key={label.id}
              id={label.id}
              name={nameOf(label)}
              disabled={!sortable}
              className={cn("group/row flex items-center transition-colors", canEdit && "hover:bg-muted/50", sortable && "pl-1.5")}
            >
              {canEdit ? (
                <button
                  type="button"
                  onClick={() => setEditing(label)}
                  aria-label={`Edit ${nameOf(label)}`}
                  className={cn(
                    "flex min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left outline-none focus-visible:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                    sortable && "pl-1.5",
                  )}
                >
                  {content}
                  <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100" />
                </button>
              ) : (
                <div className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2">{content}</div>
              )}
              {sortable && (
                <span className="flex shrink-0 pr-1.5 opacity-0 transition-opacity group-focus-within/row:opacity-100 group-hover/row:opacity-100">
                  <MoveButtons items={labels} index={index} name={nameOf(label)} onReorder={reorder} />
                </span>
              )}
            </SortableRow>
          );
        }}
      </SortableList>
    </div>
  );
}
