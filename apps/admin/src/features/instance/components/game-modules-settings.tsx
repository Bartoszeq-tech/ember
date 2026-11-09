"use client";

import { toast } from "sonner";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { GameIcon } from "@/features/games/components/game-icon";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { RouterOutputs } from "@/trpc/types";

type GameModule = RouterOutputs["instance"]["gameModules"][number];

const plural = (count: number) => `${count} ${count === 1 ? "tournament" : "tournaments"}`;

function GameModuleRow({ game }: { game: GameModule }) {
  const utils = trpc.useUtils();
  const setEnabled = trpc.instance.setGameEnabled.useMutation({
    onSuccess: async (_, { enabled }) => {
      await Promise.all([utils.instance.gameModules.invalidate(), utils.games.list.invalidate()]);
      toast.success(`${game.name} ${enabled ? "enabled" : "disabled"}`);
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not update the game module")),
  });
  const switchId = `game-module-${game.id}`;

  return (
    <div className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <GameIcon game={game} className="size-9" />
      <label htmlFor={switchId} className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate text-sm font-medium">{game.name}</span>
        <span className="truncate text-xs text-muted-foreground">
          {game.tournaments ? plural(game.tournaments) : "Not used yet"}
        </span>
      </label>
      <Switch
        id={switchId}
        checked={game.enabled}
        disabled={setEnabled.isPending}
        onCheckedChange={(enabled) => setEnabled.mutate({ gameId: game.id, enabled })}
      />
    </div>
  );
}

export function GameModulesSettings() {
  const games = trpc.instance.gameModules.useQuery();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Game modules</CardTitle>
        <CardDescription>
          Disabled games can&apos;t be picked for new tournaments. Existing tournaments keep working.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {games.error ? (
          <ErrorAlert error={games.error} />
        ) : games.isPending ? (
          <div className="divide-y">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <Skeleton className="size-9 rounded-md" />
                <div className="grid flex-1 gap-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-5 w-9 rounded-full" />
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y">
            {games.data.map((game) => (
              <GameModuleRow key={game.id} game={game} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
