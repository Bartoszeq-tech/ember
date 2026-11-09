"use client";

import { useEffect, useRef } from "react";
import { CheckIcon, PipetteIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const PRESETS = [
  "#7c3aed",
  "#2563eb",
  "#0ea5e9",
  "#0d9488",
  "#16a34a",
  "#f59e0b",
  "#ea580c",
  "#dc2626",
  "#db2777",
  "#475569",
  "#18181b",
];

const swatchClass =
  "relative flex size-8 shrink-0 items-center justify-center rounded-full ring-1 ring-foreground/10 ring-inset transition-shadow outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

function Selected({ selected }: { selected: boolean }) {
  return selected ? <CheckIcon className="size-4 text-white drop-shadow" /> : null;
}

export function BannerColorField({
  value,
  fallback,
  onChange,
  disabled,
}: {
  value: string | null;
  // Colors used while no tournament color is set, shown on the "default" swatch
  fallback: { from: string; to: string };
  onChange: (color: string | null) => void;
  disabled?: boolean;
}) {
  const customRef = useRef<HTMLInputElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const isCustom = value !== null && !PRESETS.includes(value);

  // React's onChange fires on every drag of the native picker; "change" fires once the pick is committed
  useEffect(() => {
    const input = customRef.current;
    const commit = () => input && onChangeRef.current(input.value);
    input?.addEventListener("change", commit);
    return () => input?.removeEventListener("change", commit);
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange(null)}
        title="Game default"
        aria-label="Game default"
        aria-pressed={value === null}
        style={{ backgroundImage: `linear-gradient(135deg, ${fallback.from}, ${fallback.to})` }}
        className={swatchClass}
      >
        <Selected selected={value === null} />
      </button>
      <span className="mx-1 h-5 w-px bg-border" />
      {PRESETS.map((color) => (
        <button
          key={color}
          type="button"
          disabled={disabled}
          onClick={() => onChange(color)}
          title={color}
          aria-label={color}
          aria-pressed={value === color}
          style={{ backgroundColor: color }}
          className={swatchClass}
        >
          <Selected selected={value === color} />
        </button>
      ))}
      <label
        title="Custom color"
        style={isCustom ? { backgroundColor: value } : undefined}
        className={cn(
          swatchClass,
          "cursor-pointer has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
          !isCustom && "bg-muted text-muted-foreground",
          disabled && "pointer-events-none opacity-50",
        )}
      >
        {isCustom ? <Selected selected /> : <PipetteIcon className="size-3.5" />}
        <input
          ref={customRef}
          type="color"
          disabled={disabled}
          defaultValue={value ?? "#7c3aed"}
          aria-label="Custom color"
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>
    </div>
  );
}
