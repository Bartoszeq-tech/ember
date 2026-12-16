import type { BoardColor } from "@ember/contracts";
import { cn } from "@/lib/utils";
import { boardColors } from "../board-styles";

type BoardBackgroundProps = {
  board: { color: string; bannerUrl?: string | null };
  // Darkens the banner so white text on top stays readable
  shade?: boolean;
  className?: string;
};

// The board's color, with its banner image over it when one is set; fills its positioned parent
export function BoardBackground({ board, shade = false, className }: BoardBackgroundProps) {
  return (
    <span aria-hidden className={cn("absolute inset-0 overflow-hidden", boardColors[board.color as BoardColor].background, className)}>
      {board.bannerUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={board.bannerUrl} alt="" className="size-full object-cover" />
      )}
      {board.bannerUrl && shade && <span className="absolute inset-0 bg-linear-to-t from-black/65 via-black/25 to-black/5" />}
    </span>
  );
}
