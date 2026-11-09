"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";

type SparklineProps = {
  values: number[];
  // Number of slots on the time axis; fewer values sit at the right edge and grow leftwards
  capacity: number;
  // Readout for the hovered point, e.g. "42.1% · 12s ago"
  describe: (value: number, index: number) => string;
  // "zero" anchors the scale at 0 (rates, latency); "range" fits the values (memory hovering at a level)
  scale?: "zero" | "range";
  // Smallest span the y-scale covers, so tiny noise doesn't fill the whole height
  minSpan?: number;
  className?: string;
};

const WIDTH = 100;
const HEIGHT = 40;
const PADDING = 4;

function domain(values: number[], scale: "zero" | "range", minSpan: number) {
  const max = Math.max(...values);
  if (scale === "zero") {
    return [0, Math.max(max * 1.15, minSpan)] as const;
  }
  const min = Math.min(...values);
  const span = Math.max(max - min, minSpan);
  const middle = (max + min) / 2;
  return [middle - span / 2, middle + span / 2] as const;
}

export function Sparkline({ values, capacity, describe, scale = "zero", minSpan = 1, className }: SparklineProps) {
  const gradientId = useId();
  const [hovered, setHovered] = useState<number | null>(null);

  if (values.length < 2) {
    return <div className={cn("h-10", className)} />;
  }

  const [low, high] = domain(values, scale, minSpan);
  const offset = capacity - values.length;
  const x = (index: number) => ((offset + index) / (capacity - 1)) * WIDTH;
  const y = (value: number) => PADDING + (1 - (value - low) / (high - low)) * (HEIGHT - PADDING * 2);
  const line = values.map((value, index) => `${x(index)},${y(value)}`).join(" ");
  const area = `${x(0)},${HEIGHT} ${line} ${x(values.length - 1)},${HEIGHT}`;
  const active = hovered ?? values.length - 1;

  return (
    <div
      aria-hidden
      className={cn("relative h-10", className)}
      onMouseMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const slot = Math.round(((event.clientX - rect.left) / rect.width) * (capacity - 1));
        setHovered(Math.min(values.length - 1, Math.max(0, slot - offset)));
      }}
      onMouseLeave={() => setHovered(null)}
    >
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="size-full overflow-visible text-primary">
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity={0.18} />
            <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
          </linearGradient>
        </defs>
        <polygon points={area} fill={`url(#${gradientId})`} />
        <polyline
          points={line}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.7}
          strokeWidth={1.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="absolute inset-x-0 bottom-0 h-px bg-border" />
      {hovered !== null && (
        <span className="absolute inset-y-0 w-px bg-foreground/20" style={{ left: `${x(hovered)}%` }} />
      )}
      <span
        className="absolute size-2 -translate-1/2 rounded-full bg-primary ring-2 ring-card"
        style={{ left: `${x(active)}%`, top: `${(y(values[active]) / HEIGHT) * 100}%` }}
      />
      {hovered !== null && (
        <span
          className={cn(
            "absolute -top-7 rounded-md bg-popover px-1.5 py-0.5 text-[0.6875rem] whitespace-nowrap text-popover-foreground tabular-nums shadow-sm ring-1 ring-foreground/10",
            x(hovered) > 50 && "-translate-x-full",
          )}
          style={{ left: `${x(hovered)}%` }}
        >
          {describe(values[hovered], hovered)}
        </span>
      )}
    </div>
  );
}
