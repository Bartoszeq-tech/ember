"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, CopyIcon } from "lucide-react";
import { toast } from "sonner";
import { SettingsField } from "@/components/shared/settings-field";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { usePermission } from "@/features/access/hooks/use-permissions";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import { useTournament } from "../tournament-boundary";

function CopyableId({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(value).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
      () => toast.error("Could not copy to the clipboard"),
    );
  }

  return (
    <div className="flex gap-2">
      <code className="flex h-8 min-w-0 flex-1 items-center truncate rounded-lg bg-muted px-2.5 font-mono text-xs">
        {value}
      </code>
      <Button type="button" variant="outline" size="icon" aria-label="Copy ID" onClick={copy}>
        {copied ? <CheckIcon /> : <CopyIcon />}
      </Button>
    </div>
  );
}

function DeleteTournamentButton() {
  const tournament = useTournament();
  const router = useRouter();
  const utils = trpc.useUtils();
  const [confirmation, setConfirmation] = useState("");

  const deleteTournament = trpc.tournaments.delete.useMutation({
    onSuccess: async () => {
      await Promise.all([utils.tournaments.list.invalidate(), utils.tournaments.search.invalidate()]);
      toast.success(`Deleted “${tournament.name}”`);
      router.push("/tournaments");
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not delete the tournament")),
  });

  const confirmed = confirmation.trim() === tournament.name.trim();

  return (
    <AlertDialog onOpenChange={(open) => !open && setConfirmation("")}>
      <AlertDialogTrigger render={<Button variant="destructive" />}>Delete tournament</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{tournament.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            The tournament and its role assignments will be permanently deleted. Type its name to confirm.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Input
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          placeholder={tournament.name}
          aria-label="Tournament name"
          autoComplete="off"
        />
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={!confirmed || deleteTournament.isPending}
            onClick={() => deleteTournament.mutate({ id: tournament.id })}
          >
            {deleteTournament.isPending && <Spinner />}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function AdvancedSettings() {
  const tournament = useTournament();
  const { allowed: canDelete } = usePermission("tournaments.delete", tournament.id);

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Identifiers</CardTitle>
          <CardDescription>Reference values for integrations and support.</CardDescription>
        </CardHeader>
        <CardContent className="divide-y">
          <SettingsField label="Tournament ID">
            <CopyableId value={tournament.id} />
          </SettingsField>
        </CardContent>
      </Card>

      {canDelete && (
        <Card className="ring-destructive/30">
          <CardHeader>
            <CardTitle className="text-destructive">Danger zone</CardTitle>
            <CardDescription>Actions here can&apos;t be undone.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-3 rounded-lg border border-destructive/20 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:gap-6">
              <div className="grid min-w-0 flex-1 gap-1">
                <span className="text-sm font-medium">Delete tournament</span>
                <p className="text-xs text-muted-foreground">
                  Permanently removes the tournament and every role assigned within it.
                </p>
              </div>
              <DeleteTournamentButton />
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
}
