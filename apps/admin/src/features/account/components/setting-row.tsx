import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const tones = {
  muted: "bg-muted text-muted-foreground",
  primary: "bg-primary/10 text-primary ring-1 ring-primary/20",
  success: "bg-success/10 text-success ring-1 ring-success/25",
};

export function IconTile({ icon: Icon, tone = "muted" }: { icon: LucideIcon; tone?: keyof typeof tones }) {
  return (
    <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl [&_svg]:size-4.5", tones[tone])}>
      <Icon />
    </span>
  );
}

type SettingRowProps = {
  icon: LucideIcon;
  tone?: keyof typeof tones;
  title: React.ReactNode;
  description: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
};

// Icon, label and an action on the right; stacks the action under the text on narrow screens
export function SettingRow({ icon, tone, title, description, action, className }: SettingRowProps) {
  return (
    <div className={cn("flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-4", className)}>
      <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
        <IconTile icon={icon} tone={tone} />
        <div className="grid min-w-0 flex-1 gap-0.5">
          <span className="flex flex-wrap items-center gap-2 text-sm font-medium">{title}</span>
          <span className="text-xs text-muted-foreground">{description}</span>
        </div>
      </div>
      {action && <div className="flex shrink-0 gap-2 pl-13 sm:pl-0">{action}</div>}
    </div>
  );
}
