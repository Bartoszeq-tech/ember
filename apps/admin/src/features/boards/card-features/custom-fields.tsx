"use client";

import { useEffect, useRef, useState } from "react";
import {
  CUSTOM_FIELD_TEXT_MAX_LENGTH,
  type CardFeatureValue,
  type CustomFieldDefinition,
  type CustomFieldType,
} from "@ember/contracts";
import { CalendarIcon, CheckIcon, CheckSquareIcon, HashIcon, ListIcon, SlidersHorizontalIcon, TextCursorInputIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useBoardContent } from "../content/board-content-provider";
import { useFeatureSettings } from "../content/use-board-data";
import { useEditing } from "../live/live-provider";
import { EditingTag } from "../live/presence";
import { labelPaint } from "./colors";
import { CustomFieldsSettings } from "./custom-fields-settings";
import { DatePicker } from "./date-picker";
import { formatDue, fromDay, toDay, type DateValue } from "./dates";
import { defineCardFeatureUI } from "./types";

type Values = CardFeatureValue<"customFields">;
type FieldValue = Values[string];

export const fieldTypes: Record<CustomFieldType, { label: string; icon: typeof HashIcon }> = {
  text: { label: "Text", icon: TextCursorInputIcon },
  number: { label: "Number", icon: HashIcon },
  select: { label: "Dropdown", icon: ListIcon },
  checkbox: { label: "Checkbox", icon: CheckSquareIcon },
  date: { label: "Date", icon: CalendarIcon },
};

// Reads a stored "YYYY-MM-DD" or "YYYY-MM-DDTHH:MM"; undefined for anything else, including days that don't exist
function parseDate(value: FieldValue | undefined): DateValue | undefined {
  const match = typeof value === "string" ? /^(\d{4}-\d{2}-\d{2})(?:T((?:[01]\d|2[0-3]):[0-5]\d))?$/.exec(value) : null;
  const date = match?.[1];
  if (!date || toDay(fromDay(date)) !== date) return undefined;
  return match[2] ? { date, time: match[2] } : { date };
}

// A date field's value, without its time while the field doesn't include one
export function dateFieldValue(field: CustomFieldDefinition, value: FieldValue | undefined) {
  const parsed = field.type === "date" ? parseDate(value) : undefined;
  return parsed && !field.includeTime ? { date: parsed.date } : parsed;
}

// A stored value only counts when it fits the field's current type (types can change after values were saved)
export function fieldValue(field: CustomFieldDefinition, value: FieldValue | undefined) {
  if (value === undefined) return undefined;
  switch (field.type) {
    case "text":
      return typeof value === "string" && value ? value : undefined;
    case "number":
      return typeof value === "number" ? value : undefined;
    case "checkbox":
      return value === true ? true : undefined;
    case "select":
      return typeof value === "string" ? field.options.find((option) => option.id === value) : undefined;
    case "date": {
      const date = dateFieldValue(field, value);
      return date && formatDue(date);
    }
  }
}

// A field's value as plain text, for the table and sorting
export function fieldText(field: CustomFieldDefinition, value: FieldValue | undefined) {
  const shown = fieldValue(field, value);
  if (shown === undefined) return "";
  if (typeof shown === "object") return shown.name;
  if (shown === true) return "Yes";
  return String(shown);
}

export function FieldValueChip({ field, value, compact }: { field: CustomFieldDefinition; value: FieldValue | undefined; compact?: boolean }) {
  const shown = fieldValue(field, value);
  if (shown === undefined) return null;
  if (typeof shown === "object") {
    return (
      <span title={`${field.name}: ${shown.name}`} className={cn("inline-flex h-5 max-w-full items-center truncate rounded px-1.5 text-xs font-medium", labelPaint(shown.color).soft.className)} style={labelPaint(shown.color).soft.style}>
        {compact ? shown.name : `${field.name}: ${shown.name}`}
      </span>
    );
  }
  if (shown === true) {
    return (
      <span title={field.name} className="inline-flex h-5 items-center gap-1 rounded bg-muted px-1.5 text-xs text-muted-foreground">
        <CheckIcon className="size-3" /> {field.name}
      </span>
    );
  }
  return (
    <span title={`${field.name}: ${shown}`} className="inline-flex h-5 max-w-full items-center truncate rounded bg-muted px-1.5 text-xs text-muted-foreground">
      {compact ? shown : `${field.name}: ${shown}`}
    </span>
  );
}

function DateFieldEditor({ field, value, canEdit, onChange }: { field: CustomFieldDefinition; value: FieldValue | undefined; canEdit: boolean; onChange: (value: FieldValue | undefined) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <DatePicker
      label={field.name}
      value={dateFieldValue(field, value) ?? null}
      canEdit={canEdit}
      withTime={field.includeTime ?? false}
      open={open}
      onOpenChange={setOpen}
      onChange={(next) => {
        if (!next) return onChange(undefined);
        // With times off, a time saved earlier stays with the value, for when they're turned on again
        const time = field.includeTime ? next.time : parseDate(value)?.time;
        onChange(time ? `${next.date}T${time}` : next.date);
      }}
    />
  );
}

// Edits one value. Text and numbers save when leaving the field or on Enter
export function FieldEditor({ field, value, canEdit, onChange }: { field: CustomFieldDefinition; value: FieldValue | undefined; canEdit: boolean; onChange: (value: FieldValue | undefined) => void }) {
  const stored = field.type === "text" || field.type === "number" ? String(fieldValue(field, value) ?? "") : "";
  const [text, setText] = useState(stored);
  // While typing, a change by someone else doesn't replace the text; leaving it untouched then shows theirs
  const [editing, setEditing] = useState(false);
  const initial = useRef(stored);
  useEffect(() => {
    if (!editing) setText(stored);
  }, [stored, editing]);
  useEditing(editing ? `customFields:${field.id}` : null);

  if (field.type === "checkbox") {
    const checked = value === true;
    // Same height and left edge as the text, number and dropdown editors in the rows around it
    return (
      <label className={cn("inline-flex h-8 items-center gap-2 rounded-lg pr-2 pl-2.75 text-sm", canEdit && "cursor-pointer hover:bg-muted/50")}>
        <Checkbox checked={checked} disabled={!canEdit} aria-label={field.name} onCheckedChange={(next) => onChange(next === true ? true : undefined)} />
        <span className={checked ? undefined : "text-muted-foreground"}>{checked ? "Yes" : "No"}</span>
      </label>
    );
  }
  if (field.type === "date") {
    return <DateFieldEditor field={field} value={value} canEdit={canEdit} onChange={onChange} />;
  }
  if (field.type === "select") {
    const option = fieldValue(field, value) as CustomFieldDefinition["options"][number] | undefined;
    const items = [{ value: "", label: "None" }, ...field.options.map((entry) => ({ value: entry.id, label: entry.name }))];
    return (
      <Select items={items} value={option?.id ?? ""} disabled={!canEdit} onValueChange={(next) => onChange(next ? String(next) : undefined)}>
        <SelectTrigger size="sm" className="w-full max-w-64 border-transparent bg-transparent shadow-none hover:border-input" aria-label={field.name}>
          <SelectValue>
            {() =>
              option ? (
                <span className={cn("rounded px-1.5 text-xs font-medium", labelPaint(option.color).soft.className)} style={labelPaint(option.color).soft.style}>{option.name}</span>
              ) : (
                <span className="text-muted-foreground">None</span>
              )
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} align="start">
          <SelectItem value="">
            <span className="text-muted-foreground">None</span>
          </SelectItem>
          {field.options.map((entry) => (
            <SelectItem key={entry.id} value={entry.id}>
              <span className={cn("rounded px-1.5 text-xs font-medium", labelPaint(entry.color).soft.className)} style={labelPaint(entry.color).soft.style}>{entry.name}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }
  const commit = () => {
    setEditing(false);
    const trimmed = text.trim();
    if (trimmed === stored || trimmed === initial.current) return;
    if (!trimmed) return onChange(undefined);
    if (field.type === "number") {
      const number = Number(trimmed.replace(",", "."));
      if (Number.isFinite(number)) onChange(number);
      else setText(stored);
    } else {
      onChange(trimmed);
    }
  };
  return (
    <Input
      value={text}
      disabled={!canEdit}
      inputMode={field.type === "number" ? "decimal" : undefined}
      maxLength={CUSTOM_FIELD_TEXT_MAX_LENGTH}
      placeholder={field.type === "number" ? "0" : "Empty"}
      aria-label={field.name}
      onChange={(event) => setText(event.target.value)}
      onFocus={() => {
        initial.current = stored;
        setEditing(true);
      }}
      onBlur={commit}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Enter") (event.target as HTMLInputElement).blur();
        if (event.key === "Escape") {
          event.preventDefault();
          setText(stored);
        }
      }}
      className="h-8 max-w-96 border-transparent bg-transparent shadow-none hover:border-input focus-visible:border-ring"
    />
  );
}

export function useCustomFields() {
  return useFeatureSettings("customFields")[0]?.fields ?? [];
}

export const customFieldsUI = defineCardFeatureUI<"customFields">({
  label: "Custom fields",
  icon: SlidersHorizontalIcon,
  description: "The board's own fields: dropdowns, text, numbers, checkboxes, dates",
  keywords: ["fields", "properties", "attributes", "stage", "status", "priority", "estimate", "path", "dropdown", "date"],
  Face: function CustomFieldsFace({ face }) {
    const fields = useCustomFields();
    return (
      <>
        {fields
          .filter((field) => field.showOnCard)
          .map((field) => (
            <FieldValueChip key={field.id} field={field} value={face[field.id]} compact={field.type === "select"} />
          ))}
      </>
    );
  },
  property: true,
  ownRows: true,
  // Every card shows the board's fields, so they are filled in, not added
  useAlwaysShown: () => useCustomFields().length > 0,
  // Without fields, "Custom fields" in the Add menu leads to creating some
  useAddAction: function useAddFields() {
    const { openFeatureSettings } = useBoardContent();
    return useCustomFields().length ? null : () => openFeatureSettings("customFields");
  },
  Section: function CustomFieldsSection({ value, canEdit, save, remove }) {
    const fields = useCustomFields();
    const values = value ?? {};
    return (
      <>
        {fields.map((field) => {
          const Icon = fieldTypes[field.type].icon;
          return (
            <div key={field.id} className="contents">
              <dt className="flex min-h-8 items-center gap-2 text-sm text-muted-foreground">
                <Icon className="size-4 shrink-0" /> <span className="truncate">{field.name}</span>
              </dt>
              <dd className="min-w-0">
                <FieldEditor
                  field={field}
                  value={values[field.id]}
                  canEdit={canEdit}
                  onChange={(next) => {
                    const updated = { ...values };
                    if (next === undefined) delete updated[field.id];
                    else updated[field.id] = next;
                    if (Object.keys(updated).length) save(updated);
                    else remove();
                  }}
                />
                <EditingTag target={`customFields:${field.id}`} />
              </dd>
              <span />
            </div>
          );
        })}
      </>
    );
  },
  Settings: function CustomFieldsSettingsTab({ canEdit }) {
    return <CustomFieldsSettings canEdit={canEdit} />;
  },
});
