"use client";

import { useRef, useState } from "react";
import { isCustomColor, type CustomColor } from "@ember/contracts";
import { CheckIcon, ChevronDownIcon, PipetteIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { customColorLabel, hexToHsv, hsvToHex, type Hsv } from "@/lib/colors";
import { cn } from "@/lib/utils";

// Where the picker starts while a palette color is chosen
const START_COLOR = "#3b82f6";
const HUES = "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)";
const HUE_WHEEL = "conic-gradient(#ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #d946ef, #ef4444)";

// Chromium only, and not in TypeScript's DOM types yet
type EyeDropperWindow = Window & { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } };

const clamp = (value: number, max = 1) => Math.min(max, Math.max(0, value));

type TrackProps = {
  // Position of the thumb and of the pointer, 0 to 1 from the top left
  x: number;
  y?: number;
  onMove: (x: number, y: number) => void;
  // A drag or key press is over, so the color can be saved
  onCommit: () => void;
  // Arrow keys, as steps right and up; ten at a time with Shift
  onStep: (right: number, up: number) => void;
  thumbColor: string;
  className?: string;
  style?: React.CSSProperties;
} & Pick<React.AriaAttributes, "aria-label" | "aria-valuemax" | "aria-valuenow" | "aria-valuetext">;

const arrows: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

function Track({ x, y = 0.5, onMove, onCommit, onStep, thumbColor, className, style, ...aria }: TrackProps) {
  const move = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onMove(clamp((event.clientX - box.left) / box.width), clamp((event.clientY - box.top) / box.height));
  };
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-valuemin={0}
      {...aria}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        move(event);
      }}
      onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && move(event)}
      onLostPointerCapture={onCommit}
      onKeyDown={(event) => {
        const step = arrows[event.key];
        if (!step) return;
        event.preventDefault();
        event.stopPropagation();
        const size = event.shiftKey ? 10 : 1;
        onStep(step[0] * size, step[1] * size);
      }}
      onKeyUp={(event) => arrows[event.key] && onCommit()}
      className={cn("relative cursor-crosshair touch-none outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}
      style={style}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute size-4 -translate-1/2 rounded-full border-2 border-white shadow-sm ring-1 ring-black/25"
        style={{ left: `${x * 100}%`, top: `${y * 100}%`, backgroundColor: thumbColor }}
      />
    </div>
  );
}

function ColorPanel({ value, onChange, onClose }: { value: string; onChange: (color: CustomColor) => void; onClose: () => void }) {
  // Kept as hue, saturation and brightness: greys and black have no hue in hex, and the thumbs would jump
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(isCustomColor(value) ? value : START_COLOR));
  const hex = hsvToHex(hsv);
  const [text, setText] = useState(hex.slice(1));
  // The latest pick, for commits that come before the next render
  const latest = useRef(hex);
  const saved = useRef(value);

  function pick(next: Hsv) {
    setHsv(next);
    latest.current = hsvToHex(next);
    setText(latest.current.slice(1));
  }
  // Every change can be a request, so dragging only reports the color it ends on
  function commit() {
    if (latest.current === saved.current) return;
    saved.current = latest.current;
    onChange(latest.current);
  }
  function pickHex(next: string) {
    if (next !== latest.current) pick(hexToHsv(next));
    commit();
  }
  // Takes the short form too, and goes back to the current color when it's not one
  function finishText() {
    const full = text.length === 3 ? [...text].map((digit) => digit + digit).join("") : text;
    if (full.length === 6) pickHex(`#${full}`);
    else setText(latest.current.slice(1));
  }

  const EyeDropper = (window as EyeDropperWindow).EyeDropper;
  async function pickFromScreen() {
    try {
      const { sRGBHex } = await new EyeDropper!().open();
      if (isCustomColor(sRGBHex.toLowerCase())) pickHex(sRGBHex.toLowerCase());
    } catch {
      // Cancelled with Escape
    }
  }

  return (
    <div
      className="grid gap-3"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        // Closes only this popover, not the editor or dialog it was opened from
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      <Track
        aria-label="Saturation and brightness"
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.s * 100)}
        aria-valuetext={`Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`}
        x={hsv.s}
        y={1 - hsv.v}
        thumbColor={hex}
        onMove={(x, y) => pick({ ...hsv, s: x, v: 1 - y })}
        onStep={(right, up) => pick({ ...hsv, s: clamp(hsv.s + right / 100), v: clamp(hsv.v + up / 100) })}
        onCommit={commit}
        className="h-36 rounded-md"
        style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(${hsv.h} 100% 50%)` }}
      />
      {/* The rounded ends stick out by the thumb's radius, so it stays inside them at both ends */}
      <div className="rounded-full px-2 has-focus-visible:ring-3 has-focus-visible:ring-ring/50" style={{ background: "#f00" }}>
        <Track
          aria-label="Hue"
          aria-valuemax={360}
          aria-valuenow={Math.round(hsv.h)}
          x={hsv.h / 360}
          thumbColor={`hsl(${hsv.h} 100% 50%)`}
          onMove={(x) => pick({ ...hsv, h: x * 360 })}
          onStep={(right, up) => pick({ ...hsv, h: clamp(hsv.h + right + up, 360) })}
          onCommit={commit}
          className="h-3.5 focus-visible:ring-0"
          style={{ background: HUES }}
        />
      </div>
      <div className="flex items-center gap-1.5">
        <span aria-hidden className="size-8 shrink-0 rounded-md ring-1 ring-foreground/10 ring-inset" style={{ backgroundColor: hex }} />
        <div className="relative min-w-0 flex-1">
          <span aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">
            #
          </span>
          <Input
            value={text}
            aria-label="Hex code"
            spellCheck={false}
            autoComplete="off"
            className="h-8 pl-6 font-mono uppercase"
            onFocus={(event) => event.target.select()}
            onChange={(event) => {
              const digits = event.target.value.toLowerCase().replace(/[^0-9a-f]/g, "").slice(0, 6);
              setText(digits);
              if (digits.length === 6) pickHex(`#${digits}`);
            }}
            onBlur={finishText}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              event.stopPropagation();
              finishText();
              onClose();
            }}
          />
        </div>
        {EyeDropper && (
          <Button type="button" variant="outline" size="icon-sm" className="size-8" aria-label="Pick from the screen" title="Pick from the screen" onClick={() => void pickFromScreen()}>
            <PipetteIcon />
          </Button>
        )}
      </div>
    </div>
  );
}

type CustomColorPickerProps = {
  // The chosen color, from a palette or custom
  value: string | undefined;
  onChange: (color: CustomColor) => void;
  disabled?: boolean;
  className?: string;
};

// Sits next to a palette's swatches and opens a picker for any other color
export function CustomColorPicker({ value, onChange, disabled, className }: CustomColorPickerProps) {
  const [open, setOpen] = useState(false);
  const custom = isCustomColor(value) ? value : null;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        disabled={disabled}
        aria-label={custom ? `Custom, ${customColorLabel(custom)}, selected` : "Custom"}
        className={cn(
          "flex h-8 w-full items-center gap-2 rounded-md border border-input px-2 text-xs font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-popup-open:bg-muted",
          custom && "border-foreground ring-1 ring-foreground",
          className,
        )}
      >
        <span aria-hidden className="size-4 shrink-0 rounded-full ring-1 ring-foreground/10 ring-inset" style={{ background: custom ?? HUE_WHEEL }} />
        Custom
        {custom && <span className="font-mono font-normal text-muted-foreground">{customColorLabel(custom)}</span>}
        {custom ? <CheckIcon className="ml-auto size-3.5 shrink-0" /> : <ChevronDownIcon className="ml-auto size-3.5 shrink-0 text-muted-foreground" />}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-60" aria-label="Custom color">
        <ColorPanel value={value ?? ""} onChange={onChange} onClose={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
