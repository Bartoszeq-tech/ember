import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// The standard look of a badge on a card's front, so features look alike
export function FaceBadge({
  icon: Icon,
  label,
  children,
  className,
}: {
  icon: LucideIcon;
  // Read out by screen readers and shown on hover
  label: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      title={label}
      aria-label={label}
      className={cn("inline-flex h-5 items-center gap-1 rounded px-1 text-xs text-muted-foreground tabular-nums", className)}
    >
      <Icon className="size-3.5 shrink-0" />
      {children}
    </span>
  );
}
