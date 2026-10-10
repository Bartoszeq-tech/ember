"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorAlert } from "@/components/shared/error-alert";
import { FormInput } from "@/components/shared/form-input";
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
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { usePermission } from "@/features/access/hooks/use-permission";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import { updateTournamentSchema, type UpdateTournamentValues } from "../schemas";
import { useTournament } from "./tournament-boundary";

function GeneralSettingsCard() {
  const tournament = useTournament();
  const utils = trpc.useUtils();
  const { allowed, isLoading } = usePermission("tournaments.update", tournament.id);

  const form = useForm<UpdateTournamentValues>({
    resolver: zodResolver(updateTournamentSchema),
    values: { name: tournament.name },
  });

  const updateTournament = trpc.tournaments.update.useMutation({
    onSuccess: async (updated) => {
      utils.tournaments.bySlug.setData({ slug: updated.slug }, updated);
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
            <Field data-disabled>
              <FieldLabel htmlFor="tournament-slug">Slug</FieldLabel>
              <Input id="tournament-slug" value={tournament.slug} disabled readOnly />
              <FieldDescription>Slugs are permanent because they&apos;re used in links.</FieldDescription>
            </Field>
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
        <DangerZoneCard />
      </div>
    </>
  );
}
