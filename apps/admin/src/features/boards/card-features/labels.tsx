"use client";

import { useState } from "react";
import { LABEL_COLORS, LABEL_NAME_MAX_LENGTH, type CardFeatureSettings, type LabelColor } from "@ember/contracts";
import { CheckIcon, PencilIcon, PlusIcon, SearchIcon, TagIcon, Trash2Icon } from "lucide-react";
import { CustomColorPicker } from "@/components/shared/custom-color-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useFeatureSettings } from "../content/use-board-data";
import { labelPaint, localId } from "./colors";
import { LabelsSettings } from "./labels-settings";
import { defineCardFeatureUI } from "./types";

type Label = CardFeatureSettings<"labels">["labels"][number];

export function LabelChip({ label, size = "default", className }: { label: Label; size?: "sm" | "default"; className?: string }) {
  const color = labelPaint(label.color);
  if (!label.name) {
    return <span title={`${color.label} label`} className={cn("inline-block shrink-0 rounded-full", color.solid.className, size === "sm" ? "h-2 w-9" : "h-5 w-12", className)} style={color.solid.style} />;
  }
  return (
    <span
      title={label.name}
      className={cn(
        "inline-flex max-w-full items-center truncate rounded font-medium",
        color.solid.className,
        size === "sm" ? "h-4 px-1.5 text-[0.6875rem] leading-4" : "h-6 px-2 text-xs",
        className,
      )}
      style={color.solid.style}
    >
      <span className="truncate">{label.name}</span>
    </span>
  );
}

export function ColorPicker({ value, onChange, className }: { value: LabelColor; onChange: (color: LabelColor) => void; className?: string }) {
  return (
    <div className="grid gap-2">
      <div role="radiogroup" aria-label="Colour" className={cn("grid grid-cols-5 gap-1.5", className)}>
        {LABEL_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            role="radio"
            aria-checked={value === color}
            aria-label={labelPaint(color).label}
            title={labelPaint(color).label}
            onClick={() => onChange(color)}
            className={cn(
              "flex h-7 items-center justify-center rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              labelPaint(color).solid.className,
              value === color && "ring-2 ring-foreground ring-offset-1 ring-offset-background",
            )}
          >
            {value === color && <CheckIcon className="size-3.5" />}
          </button>
        ))}
      </div>
      <CustomColorPicker value={value} onChange={onChange} />
    </div>
  );
}

// Creates or edits one label
function LabelForm({ initial, onSave, onDelete, onCancel }: { initial: Label; onSave: (label: Label) => void; onDelete?: () => void; onCancel: () => void }) {
  const [name, setName] = useState(initial.name);
  const [color, setColor] = useState<LabelColor>(initial.color);
  return (
    <form
      className="grid gap-2.5"
      onSubmit={(event) => {
        event.preventDefault();
        onSave({ ...initial, name: name.trim(), color });
      }}
    >
      <div className="flex h-10 items-center justify-center rounded-md bg-muted/50">
        <LabelChip label={{ ...initial, name: name.trim(), color }} />
      </div>
      <Input
        autoFocus
        value={name}
        maxLength={LABEL_NAME_MAX_LENGTH}
        placeholder="Name (optional)"
        aria-label="Label name"
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && (event.preventDefault(), event.stopPropagation(), onCancel())}
      />
      <ColorPicker value={color} onChange={setColor} />
      <div className="flex items-center gap-1.5">
        <Button type="submit" size="sm">
          Save
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        {onDelete && (
          <Button type="button" size="icon-sm" variant="ghost" aria-label="Delete label" title="Delete label" className="ml-auto text-muted-foreground hover:text-destructive" onClick={onDelete}>
            <Trash2Icon />
          </Button>
        )}
      </div>
    </form>
  );
}

// The board's labels: search, tick for this card (when `selected` is given), create, edit and delete
function LabelManager({ selected, onToggle, canEdit }: { selected?: string[]; onToggle?: (id: string) => void; canEdit: boolean }) {
  const [settings, saveSettings] = useFeatureSettings("labels");
  const labels = settings?.labels ?? [];
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Label | null>(null);
  const shown = labels.filter((label) => label.name.toLowerCase().includes(query.trim().toLowerCase()) || labelPaint(label.color).label.toLowerCase().includes(query.trim().toLowerCase()));

  if (editing) {
    const exists = labels.some((label) => label.id === editing.id);
    return (
      <LabelForm
        initial={editing}
        onCancel={() => setEditing(null)}
        onSave={(label) => {
          saveSettings({ labels: exists ? labels.map((entry) => (entry.id === label.id ? label : entry)) : [...labels, label] });
          if (!exists) onToggle?.(label.id);
          setEditing(null);
          setQuery("");
        }}
        onDelete={exists ? () => (saveSettings({ labels: labels.filter((entry) => entry.id !== editing.id) }), setEditing(null)) : undefined}
      />
    );
  }

  return (
    <div className="grid gap-2">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search labels…" aria-label="Search labels" className="pl-8" />
      </div>
      <ul className="grid max-h-64 gap-0.5 overflow-y-auto">
        {shown.map((label) => {
          const isOn = selected?.includes(label.id);
          return (
            <li key={label.id} className="flex items-center gap-1">
              {onToggle ? (
                <button
                  type="button"
                  aria-pressed={isOn}
                  disabled={!canEdit}
                  onClick={() => onToggle(label.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 py-1 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className={cn("flex size-4 shrink-0 items-center justify-center rounded border", isOn && "border-primary bg-primary text-primary-foreground")}>
                    {isOn && <CheckIcon className="size-3" />}
                  </span>
                  <LabelChip label={label} className="min-w-0" />
                </button>
              ) : (
                <span className="flex min-w-0 flex-1 px-1.5 py-1">
                  <LabelChip label={label} />
                </span>
              )}
              {canEdit && (
                <Button variant="ghost" size="icon-xs" aria-label={`Edit ${label.name || labelPaint(label.color).label} label`} onClick={() => setEditing(label)}>
                  <PencilIcon />
                </Button>
              )}
            </li>
          );
        })}
        {shown.length === 0 && (
          <li className="px-1.5 py-3 text-center text-sm text-muted-foreground">{labels.length ? "No labels match." : "This board has no labels yet."}</li>
        )}
      </ul>
      {canEdit && (
        <Button variant="secondary" size="sm" onClick={() => setEditing({ id: localId(), name: query.trim(), color: "blue" })}>
          <PlusIcon /> {query.trim() ? `Create “${query.trim()}”` : "Create a label"}
        </Button>
      )}
    </div>
  );
}

// Labels by id, in the board's order
function useLabelLookup() {
  const [settings] = useFeatureSettings("labels");
  return new Map((settings?.labels ?? []).map((label) => [label.id, label]));
}

export const labelsUI = defineCardFeatureUI<"labels">({
  label: "Labels",
  icon: TagIcon,
  description: "Coloured tags to group and spot cards",
  keywords: ["tags", "category", "colour", "color", "type", "group"],
  faceSlot: "top",
  property: true,
  Face: function LabelsFace({ face }) {
    const lookup = useLabelLookup();
    // In the board's order, whichever was added to the card first
    const shown = [...lookup.values()].filter((label) => face.includes(label.id));
    return (
      <>
        {shown.map((label) => (
          <LabelChip key={label.id} label={label} size="sm" />
        ))}
      </>
    );
  },
  Section: function LabelsSection({ value, canEdit, save, remove, discard }) {
    const lookup = useLabelLookup();
    const ids = [...lookup.keys()].filter((id) => value?.includes(id));
    const [open, setOpen] = useState(value === null);
    const toggle = (id: string) => {
      const next = ids.includes(id) ? ids.filter((entry) => entry !== id) : [...ids, id];
      if (next.length) save(next);
      else remove();
    };
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {ids.map((id) => (
          <LabelChip key={id} label={lookup.get(id)!} />
        ))}
        {canEdit && (
          <Popover
            open={open}
            onOpenChange={(next) => {
              setOpen(next);
              if (!next && value === null) discard();
            }}
          >
            <PopoverTrigger render={<Button variant="outline" size="icon-sm" aria-label="Choose labels" title="Choose labels" />}>
              <PlusIcon />
            </PopoverTrigger>
            <PopoverContent align="start" className="w-72">
              <LabelManager selected={ids} onToggle={toggle} canEdit={canEdit} />
            </PopoverContent>
          </Popover>
        )}
      </div>
    );
  },
  Settings: function LabelsSettingsTab({ canEdit }) {
    return <LabelsSettings canEdit={canEdit} />;
  },
});
