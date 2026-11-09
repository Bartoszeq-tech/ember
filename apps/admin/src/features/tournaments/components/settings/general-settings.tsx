"use client";

import { useId } from "react";
import { tournamentDetailsInput, type TournamentDetailsInput } from "@anymatch/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ErrorAlert } from "@/components/shared/error-alert";
import { SettingsField } from "@/components/shared/settings-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { usePermission } from "@/features/access/hooks/use-permissions";
import { useUpdateTournament } from "../../hooks/use-update-tournament";
import { useTournament } from "../tournament-boundary";

export function GeneralSettings() {
  const tournament = useTournament();
  const { allowed } = usePermission("tournaments.update", tournament.id);
  const updateTournament = useUpdateTournament();
  const nameId = useId();

  const form = useForm<TournamentDetailsInput>({
    resolver: zodResolver(tournamentDetailsInput),
    values: { name: tournament.name },
  });
  const { errors, isDirty } = form.formState;

  const submit = form.handleSubmit((values) =>
    updateTournament.mutate({ id: tournament.id, ...values }, { onSuccess: () => toast.success("Settings saved") }),
  );

  return (
    <form onSubmit={submit} noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
          <CardDescription>Basic information about the tournament.</CardDescription>
        </CardHeader>
        <CardContent>
          {updateTournament.error && <ErrorAlert error={updateTournament.error} className="mb-5" />}
          <div className="divide-y">
            <SettingsField label="Name" description="Shown on cards, the overview and in the sidebar." htmlFor={nameId}>
              <Input
                id={nameId}
                autoComplete="off"
                disabled={!allowed}
                aria-invalid={!!errors.name}
                {...form.register("name")}
              />
              {errors.name && <FieldError className="mt-2" errors={[errors.name]} />}
            </SettingsField>
          </div>
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" disabled={!allowed || !isDirty || updateTournament.isPending}>
            {updateTournament.isPending && <Spinner />}
            Save changes
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
