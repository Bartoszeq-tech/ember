"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { createTournamentInput, type CreateTournamentInput } from "@anymatch/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { ErrorAlert } from "@/components/shared/error-alert";
import { FormInput } from "@/components/shared/form-input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { tournamentPath } from "@/config/navigation";
import { usePermission } from "@/features/access/hooks/use-permissions";
import { GameSelect } from "@/features/games/components/game-select";
import { trpc } from "@/trpc/client";

const FORM_ID = "create-tournament-form";

export function CreateTournamentDialog() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const gameFieldId = useId();
  const [open, setOpen] = useState(false);
  const { allowed } = usePermission("tournaments.create");

  const form = useForm<CreateTournamentInput>({
    resolver: zodResolver(createTournamentInput),
    defaultValues: { name: "", game: "" },
  });

  const createTournament = trpc.tournaments.create.useMutation({
    onSuccess: async (tournament) => {
      await utils.tournaments.list.invalidate();
      toast.success(`Created “${tournament.name}”`);
      setOpen(false);
      router.push(tournamentPath(tournament.id));
    },
  });

  function onOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      form.reset();
      createTournament.reset();
    }
  }

  if (!allowed) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button />}>
        <PlusIcon />
        New tournament
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New tournament</DialogTitle>
          <DialogDescription>You can rename it later in the tournament&apos;s settings.</DialogDescription>
        </DialogHeader>
        <form id={FORM_ID} onSubmit={form.handleSubmit((values) => createTournament.mutate(values))} noValidate>
          <FieldGroup>
            {createTournament.error && <ErrorAlert error={createTournament.error} />}
            <FormInput
              control={form.control}
              name="name"
              label="Name"
              placeholder="Summer Cup 2026"
              autoComplete="off"
            />
            <Controller
              control={form.control}
              name="game"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={gameFieldId}>Game</FieldLabel>
                  <GameSelect
                    id={gameFieldId}
                    value={field.value || null}
                    onValueChange={(gameId) => field.onChange(gameId ?? "")}
                    onBlur={field.onBlur}
                    invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          </FieldGroup>
        </form>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <Button type="submit" form={FORM_ID} disabled={createTournament.isPending}>
            {createTournament.isPending && <Spinner />}
            Create tournament
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
