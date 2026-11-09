"use client";

import { useRouter } from "next/navigation";
import { tournamentDetailsInput, type TournamentDetailsInput } from "@anymatch/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorAlert } from "@/components/shared/error-alert";
import { FormInput } from "@/components/shared/form-input";
import { ImageUpload } from "@/components/shared/image-upload";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { usePermission } from "@/features/access/hooks/use-permissions";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import { useGame } from "@/features/games/hooks/use-game";
import { BannerColorField } from "./banner-color-field";
import { BannerShade, bannerColors, TournamentBanner, TournamentEmblem } from "./tournament-banner";
import { useTournament } from "./tournament-boundary";

function GeneralSettingsCard() {
  const tournament = useTournament();
  const utils = trpc.useUtils();
  const { allowed, isLoading } = usePermission("tournaments.update", tournament.id);

  const form = useForm<TournamentDetailsInput>({
    resolver: zodResolver(tournamentDetailsInput),
    values: { name: tournament.name },
  });

  const updateTournament = trpc.tournaments.update.useMutation({
    onSuccess: async (updated) => {
      utils.tournaments.byId.setData({ id: updated.id }, updated);
      await utils.tournaments.list.invalidate();
      toast.success("Tournament updated");
    },
  });

  const canSave = allowed && form.formState.isDirty && !updateTournament.isPending;

  return (
    <Card>
      <form onSubmit={form.handleSubmit((values) => updateTournament.mutate({ id: tournament.id, ...values }))} noValidate>
        <CardHeader>
          <CardTitle>General</CardTitle>
          <CardDescription>
            {allowed || isLoading
              ? "The tournament's display name."
              : "You don't have permission to edit this tournament."}
          </CardDescription>
        </CardHeader>
        <CardContent className="py-6">
          <FieldGroup>
            {updateTournament.error && <ErrorAlert error={updateTournament.error} />}
            <FormInput control={form.control} name="name" label="Name" disabled={!allowed} autoComplete="off" />
          </FieldGroup>
        </CardContent>
        <CardFooter className="justify-end border-t">
          <Button type="submit" disabled={!canSave}>
            {updateTournament.isPending && <Spinner />}
            Save changes
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

function BrandingCard() {
  const tournament = useTournament();
  const utils = trpc.useUtils();
  const { allowed, isLoading } = usePermission("tournaments.update", tournament.id);

  const updateTournament = trpc.tournaments.update.useMutation({
    onSuccess: async (updated) => {
      utils.tournaments.byId.setData({ id: updated.id }, updated);
      await Promise.all([utils.tournaments.list.invalidate(), utils.tournaments.search.invalidate()]);
    },
  });

  const game = useGame(tournament.game);

  const save = (field: "logo" | "banner", label: string) => async (assetId: string | null) => {
    await updateTournament.mutateAsync({ id: tournament.id, [field]: assetId });
    toast.success(assetId ? `${label} updated` : `${label} removed`);
  };

  const saveColor = (color: string | null) => {
    if (color === tournament.color) {
      return;
    }
    updateTournament.mutate(
      { id: tournament.id, color },
      {
        onSuccess: () => toast.success("Banner color updated"),
        onError: (error) => toast.error(getErrorMessage(error, "Could not update the color")),
      },
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Branding</CardTitle>
        <CardDescription>
          {allowed || isLoading
            ? "How the tournament looks on its cards and pages. Changes are saved immediately."
            : "You don't have permission to edit this tournament."}
        </CardDescription>
      </CardHeader>
      <CardContent className="py-6">
        <FieldGroup>
          <div className="relative mb-7 h-28 rounded-lg border bg-muted">
            <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
              <TournamentBanner tournament={tournament} game={game} />
              <BannerShade />
            </div>
            <TournamentEmblem tournament={tournament} game={game} className="absolute -bottom-7 left-5" />
          </div>
          <Field>
            <FieldLabel>Logo</FieldLabel>
            <FieldDescription>Shown next to the tournament's name. Square images work best.</FieldDescription>
            <ImageUpload
              purpose="tournament.logo"
              targetId={tournament.id}
              value={tournament.logoUrl}
              onChange={save("logo", "Logo")}
              disabled={!allowed}
              className="size-20"
            />
          </Field>
          <Field>
            <FieldLabel>Banner</FieldLabel>
            <FieldDescription>
              Wide header image for the tournament&apos;s card and overview. Transparent areas show the banner color.
            </FieldDescription>
            <ImageUpload
              purpose="tournament.banner"
              targetId={tournament.id}
              value={tournament.bannerUrl}
              onChange={save("banner", "Banner")}
              disabled={!allowed}
              className="w-full sm:w-60"
            />
          </Field>
          <Field>
            <FieldLabel>Banner color</FieldLabel>
            <FieldDescription>
              Background behind the banner. The game default is used until you pick one.
            </FieldDescription>
            <BannerColorField
              value={tournament.color}
              fallback={bannerColors({ game: tournament.game, color: null }, game)}
              onChange={saveColor}
              disabled={!allowed || updateTournament.isPending}
            />
          </Field>
        </FieldGroup>
      </CardContent>
    </Card>
  );
}

function DangerZoneCard() {
  const tournament = useTournament();
  const router = useRouter();
  const utils = trpc.useUtils();
  const { allowed } = usePermission("tournaments.delete", tournament.id);

  const deleteTournament = trpc.tournaments.delete.useMutation({
    onSuccess: async () => {
      await utils.tournaments.list.invalidate();
      toast.success(`Deleted “${tournament.name}”`);
      router.push("/tournaments");
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not delete the tournament")),
  });

  if (!allowed) {
    return null;
  }

  return (
    <Card className="ring-destructive/30">
      <CardHeader>
        <CardTitle>Delete tournament</CardTitle>
        <CardDescription>
          Permanently removes the tournament and every role assigned within it. This can&apos;t be undone.
        </CardDescription>
      </CardHeader>
      <CardFooter className="justify-end border-t">
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="destructive" />}>Delete tournament</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete “{tournament.name}”?</AlertDialogTitle>
              <AlertDialogDescription>
                The tournament and its role assignments will be permanently deleted.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={deleteTournament.isPending}
                onClick={() => deleteTournament.mutate({ id: tournament.id })}
              >
                {deleteTournament.isPending && <Spinner />}
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardFooter>
    </Card>
  );
}

export function TournamentSettings() {
  return (
    <>
      <PageHeader title="Settings" description="Manage how this tournament is set up." />
      <div className="grid max-w-3xl gap-6">
        <GeneralSettingsCard />
        <BrandingCard />
        <DangerZoneCard />
      </div>
    </>
  );
}
