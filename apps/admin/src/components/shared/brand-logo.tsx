import { TrophyIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandLogo({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex aspect-square size-8 items-center justify-center bg-primary text-primary-foreground clip-notch",
        className,
      )}
    >
      <TrophyIcon className="size-1/2" />
    </div>
  );
}
