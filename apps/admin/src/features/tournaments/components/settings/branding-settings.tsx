"use client";

import { toast } from "sonner";
import { ImageUpload } from "@/components/shared/image-upload";
import { SettingsField } from "@/components/shared/settings-field";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { usePermission } from "@/features/access/hooks/use-permissions";
import { useGame } from "@/features/games/hooks/use-game";
import { useUpdateTournament } from "../../hooks/use-update-tournament";
import { BannerShade, TournamentBanner, TournamentEmblem } from "../tournament-banner";
import { useTournament } from "../tournament-boundary";

function BrandingPreview() {
  const tournament = useTournament();
  const game = useGame(tournament.game);

  return (
    <div className="overflow-hidden rounded-lg ring-1 ring-foreground/10">
      <div className="relative h-28 bg-muted sm:h-32">
        <div className="absolute inset-0 overflow-hidden">
          <TournamentBanner tournament={tournament} game={game} />
          <BannerShade className="h-10 opacity-50" />
        </div>
        <TournamentEmblem tournament={tournament} game={game} className="absolute -bottom-7 left-4" />
      </div>
      <div className="flex min-h-14 flex-col justify-center border-t py-2 pr-4 pl-23">
        <span className="truncate font-heading text-sm font-semibold">{tournament.name}</span>
        <span className="truncate text-xs text-muted-foreground">{game?.name ?? tournament.game}</span>
      </div>
    </div>
  );
}

export function BrandingSettings() {
  const tournament = useTournament();
  const { allowed } = usePermission("tournaments.update", tournament.id);
  const updateTournament = useUpdateTournament();

  const save = (field: "logo" | "banner", label: string) => async (assetId: string | null) => {
    await updateTournament.mutateAsync({ id: tournament.id, [field]: assetId });
    toast.success(assetId ? `${label} updated` : `${label} removed`);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Branding</CardTitle>
        <CardDescription>Uploads are saved right away. Without them, the game&apos;s artwork is used.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        <BrandingPreview />
        <div className="divide-y">
          <SettingsField label="Logo" description="Shown next to the tournament's name. Square images work best.">
            <ImageUpload
              purpose="tournament.logo"
              targetId={tournament.id}
              value={tournament.logoUrl}
              onChange={save("logo", "Logo")}
              disabled={!allowed}
            />
          </SettingsField>
          <SettingsField
            label="Banner"
            description="Header image for the tournament's card and overview. Transparent areas show the game's colors."
          >
            <ImageUpload
              purpose="tournament.banner"
              targetId={tournament.id}
              value={tournament.bannerUrl}
              onChange={save("banner", "Banner")}
              disabled={!allowed}
            />
          </SettingsField>
        </div>
      </CardContent>
    </Card>
  );
}
