"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useEditing } from "../live/live-provider";

type InlineEditorProps = {
  initial?: string;
  placeholder?: string;
  // Names the save button for screen readers and its tooltip; the button itself is an icon
  submitLabel: string;
  maxLength: number;
  // Card titles wrap over several lines; names stay on one
  multiline?: boolean;
  // Stays open and empties after each submit, for adding several items in a row
  keepOpen?: boolean;
  // For longer text: Enter starts a new line and Ctrl/Cmd+Enter saves
  newlineOnEnter?: boolean;
  // "lg" edits a heading, like a card's title: larger text, with the buttons in a row as tall as one line of it
  size?: "default" | "lg";
  // Tells others what is being edited, e.g. "title"; see useEditing
  editing?: string;
  // `initial` is the text the editor opened with, which others may have changed since
  onSubmit: (value: string, initial: string) => void;
  onClose: () => void;
  // Extra icon buttons shown after save and cancel, e.g. delete
  extra?: React.ReactNode;
  className?: string;
  fieldClassName?: string;
};

/**
 * For menu items that open an inline editor. A closing menu gives focus back to its trigger, which would blur
 * the editor that just took it and close it again, so the menu skips that after such an item.
 * Spread `menuProps` on the DropdownMenuContent and wrap the item's action in `fromMenu`.
 */
export function useEditorFromMenu() {
  const opening = useRef(false);
  return {
    fromMenu: (open: () => void) => () => {
      opening.current = true;
      open();
    },
    menuProps: {
      finalFocus: () => {
        const restore = !opening.current;
        opening.current = false;
        return restore;
      },
    },
  };
}

/**
 * A small form that edits one line of text in place. Enter saves, Escape cancels, and clicking away saves
 * whatever was typed. Icon buttons to the right of the field do the same for pointer users; they keep focus
 * in the field, so pressing them never counts as clicking away.
 */
export function InlineEditor({
  initial: current = "",
  placeholder,
  submitLabel,
  maxLength,
  multiline = false,
  keepOpen = false,
  newlineOnEnter = false,
  size = "default",
  editing,
  onSubmit,
  onClose,
  extra,
  className,
  fieldClassName,
}: InlineEditorProps) {
  // Kept from when the editor opened. Comparing with the current text instead would make leaving the editor
  // untouched save the old text over someone else's change
  const [initial] = useState(current);
  const [value, setValue] = useState(initial);
  useEditing(editing);
  const fieldRef = useRef<HTMLTextAreaElement & HTMLInputElement>(null);

  useEffect(() => {
    fieldRef.current?.focus();
    fieldRef.current?.select();
  }, []);

  function submit(close: boolean) {
    const trimmed = value.trim();
    if (trimmed && trimmed !== initial.trim()) {
      onSubmit(trimmed, initial);
    }
    if (keepOpen && !close && trimmed) {
      setValue("");
      fieldRef.current?.focus();
      return;
    }
    onClose();
  }

  const fieldProps = {
    ref: fieldRef,
    value,
    placeholder,
    maxLength,
    "aria-label": placeholder ?? submitLabel,
    onChange: (event: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => setValue(event.target.value),
    onBlur: () => submit(true),
    onKeyDown: (event: React.KeyboardEvent) => {
      // Keep keys away from the drag-and-drop keyboard handling of the card or list around the editor
      event.stopPropagation();
      const submitKey = newlineOnEnter ? event.ctrlKey || event.metaKey : !event.shiftKey;
      if (event.key === "Enter" && submitKey && !event.nativeEvent.isComposing) {
        event.preventDefault();
        submit(false);
      } else if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    },
    className: cn(
      "w-full rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
      // One line matches the height of the icon buttons beside it
      multiline ? "field-sizing-content min-h-16 resize-none wrap-anywhere" : "h-8 py-0",
      // Same type as the card title it replaces; one line of it is as tall as the 40px buttons beside it
      size === "lg" && "min-h-10 py-1 font-heading text-xl leading-snug font-semibold",
      fieldClassName,
    ),
  };

  // Pressing a button must not blur the field first, or the blur would save and close before the click lands
  const keepFocus = (event: React.MouseEvent) => event.preventDefault();
  // Beside one line the buttons match the field's height; stacked beside several lines they stay compact
  const large = size === "lg";
  const stacked = multiline && !large;
  const buttonSize = stacked ? "icon-sm" : "icon";
  const buttonClassName = large ? "size-10 rounded-lg [&_svg:not([class*='size-'])]:size-4.5" : undefined;

  return (
    <div className={cn("flex items-start gap-1.5", className)} onPointerDown={(event) => event.stopPropagation()}>
      <div className="min-w-0 flex-1">{multiline ? <textarea rows={large ? 1 : 2} {...fieldProps} /> : <input {...fieldProps} />}</div>
      {/* Stacked beside a multi-line field, in a row beside a single-line one or a heading */}
      <div className={cn("flex shrink-0", stacked ? "flex-col gap-0.5" : "items-center", large ? "gap-1" : "gap-0.5")} onMouseDown={keepFocus}>
        <Button size={buttonSize} className={buttonClassName} aria-label={submitLabel} title={`${submitLabel} (${newlineOnEnter ? "Ctrl+Enter" : "Enter"})`} onClick={() => submit(false)}>
          <CheckIcon />
        </Button>
        <Button size={buttonSize} variant={large ? "outline" : "ghost"} className={buttonClassName} aria-label="Cancel" title="Cancel (Esc)" onClick={onClose}>
          <XIcon />
        </Button>
        {extra}
      </div>
    </div>
  );
}
