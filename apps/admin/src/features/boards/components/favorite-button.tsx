"use client";

import { StarIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";

// Marks a board as one of the signed-in user's favorites. Shows at once everywhere: tiles, board and sidebar
function useSetFavorite() {
  const utils = trpc.useUtils();
  const apply = (id: string, favorite: boolean) => {
    utils.boards.list.setData(undefined, (boards) => boards?.map((board) => (board.id === id ? { ...board, favorite } : board)));
    utils.boards.byId.setData({ id }, (board) => board && { ...board, favorite });
  };
  return trpc.boards.setFavorite.useMutation({
    onMutate: async ({ id, favorite }) => {
      // A refetch already on its way would briefly bring the old star back
      await Promise.all([utils.boards.list.cancel(), utils.boards.byId.cancel({ id })]);
      apply(id, favorite);
    },
    onError: (error, { id, favorite }) => {
      apply(id, !favorite);
      toast.error(getErrorMessage(error, "Could not update your favorites"));
    },
    onSettled: (_data, _error, { id }) => Promise.all([utils.boards.list.invalidate(), utils.boards.byId.invalidate({ id })]),
  });
}

// A star for the coloured board tiles and header, filled when the board is a favorite
export function FavoriteButton({ board, className }: { board: { id: string; name: string; favorite: boolean }; className?: string }) {
  const setFavorite = useSetFavorite();
  return (
    <button
      type="button"
      aria-pressed={board.favorite}
      aria-label={`Favorite ${board.name}`}
      title={board.favorite ? "Remove from favorites" : "Add to favorites"}
      disabled={setFavorite.isPending}
      onClick={() => setFavorite.mutate({ id: board.id, favorite: !board.favorite })}
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-md text-white outline-none transition hover:bg-black/20 focus-visible:ring-3 focus-visible:ring-white/60",
        className,
      )}
    >
      <StarIcon className={cn("size-4.5 drop-shadow", board.favorite && "fill-amber-300 text-amber-300")} />
    </button>
  );
}
