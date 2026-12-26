"use client";

import { useMemo, useState } from "react";
import {
  CUSTOM_FIELD_NAME_MAX_LENGTH,
  CUSTOM_FIELD_TYPES,
  MAX_CUSTOM_FIELD_OPTIONS,
  MAX_CUSTOM_FIELDS,
  type CustomFieldDefinition,
  type CustomFieldType,
  type LabelColor,
} from "@ember/contracts";
import { ArrowDownIcon, ArrowUpIcon, ChevronDownIcon, PlusIcon, SlidersHorizontalIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { plural } from "../content/confirm-delete-dialog";
import { useBoardCardFaces, useFeatureSettings } from "../content/use-board-data";
import { labelColors, localId } from "./colors";
import { fieldTypes, fieldValue } from "./custom-fields";
import { ColorPicker } from "./labels";
import { ConfirmDeleteButton, settingsListClassName } from "./settings-parts";

type Option = CustomFieldDefinition["options"][number];

const typeHints: Record<CustomFieldType, string> = {
  text: "Free text, like a path or a link",
  number: "A number, like an estimate",
  select: "One choice from a list, like a stage",
  checkbox: "Yes or no, like Approved",
  date: "A day, optionally with a time",
};

// Moves the item at `index` one place up (-1) or down (+1)
function shift<T>(items: T[], index: number, offset: -1 | 1) {
  const next = [...items];
  next.splice(index + offset, 0, ...next.splice(index, 1));
  return next;
}

// How many cards have a value for each field that fits the field's current type
function useFieldUsage(fields: CustomFieldDefinition[]) {
  const faces = useBoardCardFaces();
  return useMemo(() => {
    const counts = new Map<string, number>();
    for (const face of faces) {
      const values = face.customFields;
      if (!values) continue;
      for (const field of fields) {
        if (fieldValue(field, values[field.id]) !== undefined) counts.set(field.id, (counts.get(field.id) ?? 0) + 1);
      }
    }
    return counts;
  }, [faces, fields]);
}

// The field types as cards to pick from, each with what it's for
function TypePicker({ value, onChange }: { value: CustomFieldType; onChange: (type: CustomFieldType) => void }) {
  return (
    <div role="radiogroup" aria-label="Field type" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {CUSTOM_FIELD_TYPES.map((type) => {
        const Icon = fieldTypes[type].icon;
        const selected = value === type;
        return (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(type)}
            className={cn(
              "grid gap-1 rounded-lg border bg-background p-2.5 text-left outline-none transition-colors hover:border-foreground/25 focus-visible:ring-3 focus-visible:ring-ring/50",
              selected && "border-primary bg-primary/5 ring-1 ring-primary hover:border-primary",
            )}
          >
            <span className="flex items-center gap-1.5 text-sm font-medium">
              <Icon className={cn("size-4", selected ? "text-primary" : "text-muted-foreground")} />
              {fieldTypes[type].label}
            </span>
            <span className="text-xs leading-snug text-muted-foreground">{typeHints[type]}</span>
          </button>
        );
      })}
    </div>
  );
}

function OptionColor({ option, onChange }: { option: Option; onChange: (color: LabelColor) => void }) {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={`Colour of ${option.name}`}
            title="Change colour"
            className={cn("size-5 shrink-0 rounded-full ring-offset-2 ring-offset-background outline-none hover:ring-2 hover:ring-foreground/20 focus-visible:ring-3 focus-visible:ring-ring/50", labelColors[option.color].solid)}
          />
        }
      />
      <PopoverContent align="start" className="w-56">
        <ColorPicker value={option.color} onChange={onChange} />
      </PopoverContent>
    </Popover>
  );
}

function OptionsEditor({ options, onChange }: { options: Option[]; onChange: (options: Option[]) => void }) {
  const [name, setName] = useState("");
  const update = (id: string, patch: Partial<Option>) => onChange(options.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)));
  const add = () => {
    if (!name.trim()) return;
    const colors = Object.keys(labelColors) as LabelColor[];
    onChange([...options, { id: localId(), name: name.trim(), color: colors[options.length % colors.length]! }]);
    setName("");
  };

  return (
    <div className="grid gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">Choices</span>
      {options.length > 0 && (
        <ul className="grid gap-0.5 rounded-lg border bg-background p-1">
          {options.map((option, index) => (
            <li key={option.id} className="group/option flex items-center gap-2 rounded-md py-0.5 pr-0.5 pl-2 hover:bg-muted/50">
              <OptionColor option={option} onChange={(color) => update(option.id, { color })} />
              <Input
                defaultValue={option.name}
                maxLength={CUSTOM_FIELD_NAME_MAX_LENGTH}
                aria-label="Choice name"
                className="h-7 border-transparent bg-transparent px-1.5 shadow-none hover:border-input focus-visible:border-ring"
                onBlur={(event) => {
                  const next = event.target.value.trim();
                  if (!next) event.target.value = option.name;
                  else if (next !== option.name) update(option.id, { name: next });
                }}
                onKeyDown={(event) => event.key === "Enter" && (event.preventDefault(), event.currentTarget.blur())}
              />
              <span className="flex shrink-0 opacity-0 transition-opacity group-focus-within/option:opacity-100 group-hover/option:opacity-100">
                <Button variant="ghost" size="icon-xs" aria-label={`Move ${option.name} up`} disabled={index === 0} onClick={() => onChange(shift(options, index, -1))}>
                  <ArrowUpIcon />
                </Button>
                <Button variant="ghost" size="icon-xs" aria-label={`Move ${option.name} down`} disabled={index === options.length - 1} onClick={() => onChange(shift(options, index, 1))}>
                  <ArrowDownIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Remove ${option.name}`}
                  className="hover:text-destructive"
                  onClick={() => onChange(options.filter((entry) => entry.id !== option.id))}
                >
                  <XIcon />
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {options.length < MAX_CUSTOM_FIELD_OPTIONS && (
        <div className="flex items-center gap-1.5">
          <Input
            value={name}
            placeholder={options.length ? "Add a choice…" : "First choice, e.g. To do"}
            maxLength={CUSTOM_FIELD_NAME_MAX_LENGTH}
            aria-label="New choice"
            className="h-8"
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                add();
              }
            }}
          />
          <Button variant="outline" size="sm" disabled={!name.trim()} onClick={add}>
            <PlusIcon /> Add
          </Button>
        </div>
      )}
    </div>
  );
}

function SettingSwitch({ title, hint, checked, onChange }: { title: string; hint: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5">
      <span className="grid gap-0.5">
        <span className="text-sm font-medium">{title}</span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

function FieldDetails({
  field,
  index,
  count,
  used,
  onChange,
  onMove,
  onDelete,
}: {
  field: CustomFieldDefinition;
  index: number;
  count: number;
  used: number;
  onChange: (patch: Partial<CustomFieldDefinition>) => void;
  onMove: (offset: -1 | 1) => void;
  onDelete: () => void;
}) {
  return (
    <div className="grid gap-4 border-t bg-muted/30 p-3">
      <label className="grid gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">Name</span>
        <Input
          defaultValue={field.name}
          maxLength={CUSTOM_FIELD_NAME_MAX_LENGTH}
          className="h-9 bg-background"
          onBlur={(event) => {
            const next = event.target.value.trim();
            if (!next) event.target.value = field.name;
            else if (next !== field.name) onChange({ name: next });
          }}
          onKeyDown={(event) => event.key === "Enter" && (event.preventDefault(), event.currentTarget.blur())}
        />
      </label>
      <div className="grid gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">Type</span>
        <TypePicker value={field.type} onChange={(type) => onChange({ type })} />
        {used > 0 && (
          <p className="text-xs text-muted-foreground">
            {plural(used, "card")} {used === 1 ? "has" : "have"} a value. Values that don&apos;t fit a new type are hidden, and come back if you switch back.
          </p>
        )}
      </div>
      {field.type === "select" && <OptionsEditor options={field.options} onChange={(options) => onChange({ options })} />}
      {field.type === "date" && (
        <SettingSwitch
          title="Include time"
          hint="Lets cards add a time to the date. Turning it off hides times already set, without deleting them."
          checked={field.includeTime ?? false}
          onChange={(includeTime) => onChange({ includeTime })}
        />
      )}
      <SettingSwitch
        title="Show on cards"
        hint="Show the value on the front of cards, not only when a card is open."
        checked={field.showOnCard}
        onChange={(showOnCard) => onChange({ showOnCard })}
      />
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="sm" disabled={index === 0} onClick={() => onMove(-1)}>
          <ArrowUpIcon /> Move up
        </Button>
        <Button variant="ghost" size="sm" disabled={index === count - 1} onClick={() => onMove(1)}>
          <ArrowDownIcon /> Move down
        </Button>
        <ConfirmDeleteButton
          className="ml-auto"
          label={used ? `Delete, filled on ${plural(used, "card")}` : "Delete field"}
          onConfirm={onDelete}
        />
      </div>
    </div>
  );
}

function NewField({ onCreate, onCancel }: { onCreate: (field: CustomFieldDefinition) => void; onCancel: () => void }) {
  const [name, setName] = useState("");
  const [type, setType] = useState<CustomFieldType>("select");
  const [includeTime, setIncludeTime] = useState(false);
  return (
    <form
      className="grid gap-3 rounded-xl border bg-muted/30 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) return;
        // Dropdowns are usually what people want to see at a glance, so they show on cards from the start
        onCreate({ id: localId(), name: name.trim(), type, options: [], showOnCard: type === "select", ...(type === "date" && { includeTime }) });
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      <Input
        autoFocus
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Field name, e.g. Stage or Estimate"
        maxLength={CUSTOM_FIELD_NAME_MAX_LENGTH}
        aria-label="New field name"
        className="h-9 bg-background"
      />
      <TypePicker value={type} onChange={setType} />
      {type === "date" && <SettingSwitch title="Include time" hint="Lets cards add a time to the date." checked={includeTime} onChange={setIncludeTime} />}
      <div className="flex justify-end gap-1.5">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={!name.trim()}>
          Create field
        </Button>
      </div>
    </form>
  );
}

// The board's custom fields: add, rename, retype, reorder, choose what shows on cards, delete
export function CustomFieldsSettings({ canEdit }: { canEdit: boolean }) {
  const [settings, saveSettings] = useFeatureSettings("customFields");
  const fields = useMemo(() => settings?.fields ?? [], [settings]);
  const usage = useFieldUsage(fields);
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const full = fields.length >= MAX_CUSTOM_FIELDS;

  const save = (next: CustomFieldDefinition[]) => saveSettings({ fields: next });
  const change = (id: string, patch: Partial<CustomFieldDefinition>) => save(fields.map((field) => (field.id === id ? { ...field, ...patch } : field)));

  const composer = adding && (
    <NewField
      onCancel={() => setAdding(false)}
      onCreate={(field) => {
        save([...fields, field]);
        setAdding(false);
        // A new dropdown needs its choices next
        if (field.type === "select") setOpen(field.id);
      }}
    />
  );

  if (fields.length === 0) {
    return (
      composer || (
        <Empty className="rounded-xl border border-dashed py-10">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SlidersHorizontalIcon />
            </EmptyMedia>
            <EmptyTitle>No custom fields yet</EmptyTitle>
            <EmptyDescription>Fields give every card the same slots to fill in, like a stage, a path or an estimate.</EmptyDescription>
          </EmptyHeader>
          {canEdit && (
            <EmptyContent>
              <Button size="sm" onClick={() => setAdding(true)}>
                <PlusIcon /> Create a field
              </Button>
            </EmptyContent>
          )}
        </Empty>
      )
    );
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-2">
        <span className="flex-1 text-xs text-muted-foreground tabular-nums">{plural(fields.length, "field")}</span>
        {canEdit && (
          <Button size="sm" disabled={full || adding} title={full ? `A board can have up to ${MAX_CUSTOM_FIELDS} fields` : undefined} onClick={() => setAdding(true)}>
            <PlusIcon /> New field
          </Button>
        )}
      </div>

      {composer}

      <ul className={settingsListClassName}>
        {fields.map((field, index) => {
          const Icon = fieldTypes[field.type].icon;
          const expanded = open === field.id;
          const used = usage.get(field.id) ?? 0;
          const summary = [
            field.type === "date" && field.includeTime ? "Date and time" : fieldTypes[field.type].label,
            field.type === "select" && plural(field.options.length, "choice"),
            used ? `filled on ${plural(used, "card")}` : "not filled in yet",
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <li key={field.id}>
              <div className={cn("flex items-center gap-3 px-3 py-2", expanded && "bg-muted/30")}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Icon className="size-4" />
                </span>
                <span className="grid min-w-0 flex-1 gap-0.5 leading-tight">
                  <span className="truncate text-sm font-medium">{field.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{summary}</span>
                </span>
                <Switch
                  checked={field.showOnCard}
                  disabled={!canEdit}
                  aria-label={`Show ${field.name} on cards`}
                  title={field.showOnCard ? "Shown on cards" : "Hidden on cards"}
                  onCheckedChange={(showOnCard) => change(field.id, { showOnCard })}
                />
                {canEdit && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`${expanded ? "Close" : "Edit"} ${field.name}`}
                    aria-expanded={expanded}
                    onClick={() => setOpen(expanded ? null : field.id)}
                  >
                    <ChevronDownIcon className={cn("transition-transform", expanded && "rotate-180")} />
                  </Button>
                )}
              </div>
              {expanded && (
                <FieldDetails
                  field={field}
                  index={index}
                  count={fields.length}
                  used={used}
                  onChange={(patch) => change(field.id, patch)}
                  onMove={(offset) => save(shift(fields, index, offset))}
                  onDelete={() => {
                    save(fields.filter((entry) => entry.id !== field.id));
                    setOpen(null);
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
      {fields.length > 0 && (
        <p className="text-xs text-muted-foreground">The switch on each field shows its value on the front of cards.</p>
      )}
    </div>
  );
}
