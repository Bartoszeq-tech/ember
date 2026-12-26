"use client";

import { useState } from "react";
import { CARD_COVER_STYLES, LABEL_COLORS, type CardCoverStyle, type CardFeatureValue } from "@ember/contracts";
import { CheckIcon, ChevronDownIcon, PaintBucketIcon, Trash2Icon } from "lucide-react";
import { CustomColorPicker } from "@/components/shared/custom-color-picker";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Paint } from "@/lib/colors";
import { cn } from "@/lib/utils";
import { labelPaint } from "./colors";
import { defineCardFeatureUI } from "./types";

export type CardCover = CardFeatureValue<"cover">;

const styleLabels: Record<CardCoverStyle, string> = { band: "Band", full: "Full card" };

// The board card's look with a cover; see BoardCard. Full covers take the colour's own text colour
export function coverPaint(cover: CardCover | undefined) {
  if (!cover) return { band: null, card: null, full: false };
  const color = labelPaint(cover.color).solid;
  return cover.style === "full"
    ? { band: null, card: { ...color, className: cn(color.className, "ring-0 font-semibold") }, full: true }
    : { band: color, card: null, full: false };
}

// A small drawing of a card with each style, so the choice shows what it does
function StylePreview({ style, color }: { style: CardCoverStyle; color: Paint }) {
  const lines = (
    <>
      <span className="h-1.5 w-4/5 rounded-full bg-current opacity-35" />
      <span className="h-1.5 w-1/2 rounded-full bg-current opacity-35" />
    </>
  );
  if (style === "full") {
    return <span className={cn("flex h-14 w-full flex-col justify-end gap-1 rounded-md p-2", color.className)} style={color.style}>{lines}</span>;
  }
  return (
    <span className="flex h-14 w-full flex-col overflow-hidden rounded-md bg-card text-muted-foreground ring-1 ring-foreground/10">
      <span className={cn("h-5 shrink-0", color.className)} style={color.style} />
      <span className="flex flex-1 flex-col justify-center gap-1 px-2">{lines}</span>
    </span>
  );
}

function CoverPicker({ value, onChange, onRemove }: { value: CardCover | null; onChange: (cover: CardCover) => void; onRemove: () => void }) {
  const color = value?.color ?? "blue";
  const style = value?.style ?? "band";
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Style</span>
        <div role="radiogroup" aria-label="Cover style" className="grid grid-cols-2 gap-2">
          {CARD_COVER_STYLES.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={style === option}
              onClick={() => onChange({ color, style: option })}
              className={cn(
                "grid gap-1.5 rounded-lg p-1.5 text-xs font-medium outline-none ring-1 ring-foreground/10 transition-shadow hover:ring-foreground/25 focus-visible:ring-3 focus-visible:ring-ring/50",
                style === option && "ring-2 ring-primary hover:ring-primary",
              )}
            >
              <StylePreview style={option} color={labelPaint(color).solid} />
              {styleLabels[option]}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-2">
        <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Colour</span>
        <div role="radiogroup" aria-label="Cover colour" className="grid grid-cols-5 gap-1.5">
          {LABEL_COLORS.map((option) => {
            const on = value?.color === option;
            const { label, solid } = labelPaint(option);
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={label}
                title={label}
                onClick={() => onChange({ color: option, style })}
                className={cn(
                  "flex h-8 items-center justify-center rounded-md outline-none transition-transform hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring/50",
                  solid.className,
                  on && "ring-2 ring-foreground ring-offset-2 ring-offset-popover",
                )}
              >
                {on && <CheckIcon className="size-4" />}
              </button>
            );
          })}
        </div>
        <CustomColorPicker value={value?.color} onChange={(custom) => onChange({ color: custom, style })} />
      </div>
      {value && (
        <Button variant="ghost" size="sm" className="justify-self-start text-muted-foreground hover:text-destructive" onClick={onRemove}>
          <Trash2Icon /> Remove cover
        </Button>
      )}
    </div>
  );
}

export const coverUI = defineCardFeatureUI<"cover">({
  label: "Cover",
  icon: PaintBucketIcon,
  description: "Colour the card, as a band on top or the whole card",
  keywords: ["colour", "color", "background", "highlight", "paint"],
  property: true,
  Section: function CoverSection({ value, canEdit, save, remove, discard }) {
    // A cover just added from the "Add" menu opens straight into the picker; closing it without a pick drops it
    const [open, setOpen] = useState(value === null && canEdit);
    return (
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next && value === null) discard();
        }}
      >
        {/* Looks like the other Details editors: borderless until hovered, the same height and left edge */}
        <PopoverTrigger
          disabled={!canEdit}
          className={cn(
            "group/cover flex h-8 w-full max-w-64 items-center gap-2 rounded-lg border border-transparent px-2.5 text-left text-sm outline-none transition-colors",
            "hover:border-input focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:border-input dark:hover:bg-input/30",
            "disabled:cursor-default disabled:hover:border-transparent dark:disabled:hover:bg-transparent",
          )}
        >
          {value ? (
            <>
              <span className={cn("h-4 w-6 shrink-0 rounded", labelPaint(value.color).solid.className)} style={labelPaint(value.color).solid.style} />
              <span className="font-medium">{labelPaint(value.color).label}</span>
              <span className="text-xs text-muted-foreground">{styleLabels[value.style]}</span>
            </>
          ) : (
            <span className="text-muted-foreground">Pick a colour</span>
          )}
          {canEdit && <ChevronDownIcon className="ml-auto size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/cover:opacity-100 group-data-popup-open/cover:opacity-100" />}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72">
          <CoverPicker
            value={value}
            onChange={save}
            onRemove={() => {
              setOpen(false);
              remove();
            }}
          />
        </PopoverContent>
      </Popover>
    );
  },
});
