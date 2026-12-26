"use client";

import { BOARD_COLORS, type BoardColor } from "@ember/contracts";
import { CheckIcon } from "lucide-react";
import { CustomColorPicker } from "@/components/shared/custom-color-picker";
import { cn } from "@/lib/utils";
import { boardPaint } from "../board-styles";

type BoardColorPickerProps = {
  value: BoardColor;
  onChange: (color: BoardColor) => void;
  disabled?: boolean;
};

export function BoardColorPicker({ value, onChange, disabled }: BoardColorPickerProps) {
  return (
    <div className="grid gap-2">
      <div role="radiogroup" aria-label="Background" className="grid grid-cols-8 gap-2">
        {BOARD_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            role="radio"
            aria-checked={value === color}
            aria-label={boardPaint(color).label}
            title={boardPaint(color).label}
            disabled={disabled}
            onClick={() => onChange(color)}
            className={cn(
              "flex h-8 w-full items-center justify-center rounded-md text-white outline-none transition-transform hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
              boardPaint(color).background.className,
              value === color && "ring-2 ring-foreground/80 ring-offset-2 ring-offset-background",
            )}
          >
            {value === color && <CheckIcon className="size-4 drop-shadow" />}
          </button>
        ))}
      </div>
      <CustomColorPicker value={value} onChange={onChange} disabled={disabled} />
    </div>
  );
}
