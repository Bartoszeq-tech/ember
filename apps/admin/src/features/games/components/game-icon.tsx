import { cn } from "@/lib/utils";
import type { GameModule } from "@/trpc/types";

export function GameIcon({ game, className }: { game: Pick<GameModule, "name" | "icon">; className?: string }) {
  return (
    // Plain img since module icons may come from anywhere once modules load dynamically
    // eslint-disable-next-line @next/next/no-img-element
    <img src={game.icon} alt="" className={cn("size-6 shrink-0 rounded-md object-contain", className)} />
  );
}
