"use client";

import { useState } from "react";
import { KeyRoundIcon, Link2Icon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { SettingRow } from "@/components/shared/setting-row";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { useUpdateAccess, type Access } from "./use-access";

function describeUnconnected({ unconnectedUsers, linkByEmail }: Access) {
  if (unconnectedUsers === 0) return "Everyone has already connected one.";
  const people = unconnectedUsers === 1 ? "1 person hasn't" : `${unconnectedUsers} people haven't`;
  return linkByEmail
    ? `${people} connected one yet. They can still get in with a provider that uses the same email.`
    : `${people} connected one yet and won't be able to sign in, because matching accounts by email is off.`;
}

function PasswordRow({ access }: { access: Access }) {
  const [confirming, setConfirming] = useState(false);
  const update = useUpdateAccess();

  return (
    <>
      <SettingRow
        icon={KeyRoundIcon}
        title={
          <>
            Password sign-in
            {access.passwordForced && !access.passwordSignIn && <Badge variant="warning">Forced on by the server</Badge>}
          </>
        }
        description={
          access.passwordForced && !access.passwordSignIn
            ? "Off here, but FORCE_PASSWORD_SIGN_IN keeps it working. Remove that variable once a provider works again."
            : "Sign in with an email or username and a password. Turn it off to allow only the providers above."
        }
        action={
          <Switch
            aria-label="Password sign-in"
            checked={access.passwordSignIn}
            disabled={update.isPending}
            onCheckedChange={(on) => {
              update.reset();
              if (on) update.mutate({ passwordSignIn: true });
              else setConfirming(true);
            }}
          />
        }
      />
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Turn off password sign-in?</AlertDialogTitle>
            <AlertDialogDescription>
              People will need a connected provider account to sign in. {describeUnconnected(access)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {update.error && <ErrorAlert title="Can't turn it off yet" error={update.error} />}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={update.isPending}
              onClick={() => update.mutate({ passwordSignIn: false }, { onSuccess: () => setConfirming(false) })}
            >
              {update.isPending && <Spinner />}
              Turn off
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function SignInCard({ access }: { access: Access }) {
  const update = useUpdateAccess();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Signing in</CardTitle>
        <CardDescription>How people with an account prove it&apos;s them.</CardDescription>
      </CardHeader>
      <CardContent className="divide-y">
        <PasswordRow access={access} />
        <SettingRow
          icon={Link2Icon}
          title="Match accounts by email"
          description="A provider opens the account with the same verified email."
          action={
            <Switch
              aria-label="Match accounts by email"
              checked={update.isPending ? update.variables.linkByEmail : access.linkByEmail}
              disabled={update.isPending}
              onCheckedChange={(linkByEmail) => update.mutate({ linkByEmail })}
            />
          }
        />
      </CardContent>
    </Card>
  );
}
