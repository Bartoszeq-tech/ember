import { cn } from "@/lib/utils";
import type { GameModule } from "@/trpc/types";

export type IconShape = "rounded" | "notch" | "square";

export const iconShapeClass: Record<IconShape, string> = {
  rounded: "rounded-md",
  notch: "clip-notch",
  square: "",
};

export function GameIcon({
  game,
  shape = "rounded",
  className,
}: {
  game: Pick<GameModule, "name" | "icon">;
  shape?: IconShape;
  className?: string;
}) {
  return (
    // Plain img since module icons may come from anywhere once modules load dynamically
    // eslint-disable-next-line @next/next/no-img-element
    <img src={game.icon} alt="" className={cn("size-6 shrink-0 object-contain", iconShapeClass[shape], className)} />
  );
}
