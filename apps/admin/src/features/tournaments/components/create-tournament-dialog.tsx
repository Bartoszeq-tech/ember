"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon } from "lucide-react";
import { useForm } from "react-hook-form";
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
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { tournamentPath } from "@/config/navigation";
import { usePermission } from "@/features/access/hooks/use-permission";
import { trpc } from "@/trpc/client";
import { createTournamentSchema, slugify, type CreateTournamentValues } from "../schemas";

const FORM_ID = "create-tournament-form";

export function CreateTournamentDialog() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(false);
  const { allowed } = usePermission("tournaments.create");

  const form = useForm<CreateTournamentValues>({
    resolver: zodResolver(createTournamentSchema),
    defaultValues: { name: "", slug: "" },
  });

  const createTournament = trpc.tournaments.create.useMutation({
    onSuccess: async (tournament) => {
      await utils.tournaments.list.invalidate();
      toast.success(`Created “${tournament.name}”`);
      setOpen(false);
      router.push(tournamentPath(tournament.slug));
    },
  });

  function onOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      form.reset();
      createTournament.reset();
    }
  }

  // Keep the slug in sync with the name until the user edits the slug themselves
  function syncSlug(name: string) {
    if (!form.getFieldState("slug").isDirty) {
      form.setValue("slug", slugify(name), { shouldValidate: form.formState.isSubmitted });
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
          <DialogDescription>The slug is used in URLs and can&apos;t be changed later.</DialogDescription>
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
              onInput={(event) => syncSlug(event.currentTarget.value)}
            />
            <FormInput
              control={form.control}
              name="slug"
              label="Slug"
              placeholder="summer-cup-2026"
              autoComplete="off"
              description="Lowercase letters, numbers and hyphens."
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
