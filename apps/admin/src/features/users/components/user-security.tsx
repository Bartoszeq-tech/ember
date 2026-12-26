"use client";

import { useState } from "react";
import { KeyRoundIcon, LogOutIcon, MailIcon, ShieldCheckIcon, ShieldOffIcon } from "lucide-react";
import { toast } from "sonner";
import { SettingRow } from "@/components/shared/setting-row";
import {
  AlertDialog,
  AlertDialogAction,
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
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import { useUser } from "./user-boundary";

type ConfirmButtonProps = {
  label: string;
  icon: React.ComponentType;
  title: string;
  description: string;
  confirmLabel: string;
  pending: boolean;
  destructive?: boolean;
  onConfirm: () => Promise<unknown>;
};

function ConfirmButton({ label, icon: Icon, title, description, confirmLabel, pending, destructive, onConfirm }: ConfirmButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant={destructive ? "destructive" : "outline"} size="sm" onClick={() => setOpen(true)}>
        <Icon />
        {label}
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant={destructive ? "destructive" : "default"}
              disabled={pending}
              onClick={() => onConfirm().then(() => setOpen(false), () => undefined)}
            >
              {pending && <Spinner />}
              {confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function UserSecurity() {
  const user = useUser();
  const utils = trpc.useUtils();
  const signInOptions = trpc.instance.signInOptions.useQuery();
  const passwordsOff = signInOptions.data?.password === false;

  const sendReset = trpc.users.sendPasswordReset.useMutation({
    onSuccess: () => toast.success("Reset link sent", { description: `Emailed to ${user.email}.` }),
    onError: (error) => toast.error(getErrorMessage(error, "Could not send the reset link")),
  });

  const disableTwoFactor = trpc.users.disableTwoFactor.useMutation({
    onSuccess: async () => {
      await utils.users.invalidate();
      toast.success("Two-factor authentication turned off");
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not turn off two-factor authentication")),
  });

  const revokeSessions = trpc.users.revokeSessions.useMutation({
    onSuccess: ({ count }) =>
      toast.success(count === 0 ? "No active sessions" : `Signed out of ${count} ${count === 1 ? "session" : "sessions"}`),
    onError: (error) => toast.error(getErrorMessage(error, "Could not sign them out")),
  });

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Sign-in</CardTitle>
          <CardDescription>Help this user get back into their account.</CardDescription>
        </CardHeader>
        <CardContent className="divide-y">
          <SettingRow
            icon={KeyRoundIcon}
            title="Password"
            description={passwordsOff ? "Signing in with a password is turned off for this instance." : "Email a reset link to choose a new password."}
            action={
              <Button
                variant="outline"
                size="sm"
                disabled={sendReset.isPending || passwordsOff}
                onClick={() => sendReset.mutate({ id: user.id })}
              >
                {sendReset.isPending ? <Spinner /> : <MailIcon />}
                Send reset link
              </Button>
            }
          />
          <SettingRow
            icon={user.twoFactorEnabled ? ShieldCheckIcon : ShieldOffIcon}
            tone={user.twoFactorEnabled ? "success" : "muted"}
            title={
              <>
                Two-factor authentication
                {user.twoFactorEnabled ? <Badge variant="success">On</Badge> : <Badge variant="secondary">Off</Badge>}
              </>
            }
            description={
              user.twoFactorEnabled
                ? "Turn it off if they lost their authenticator and backup codes. They can set it up again."
                : "They haven't set up an authenticator app. Only they can turn it on."
            }
            action={
              user.twoFactorEnabled && (
                <ConfirmButton
                  label="Turn off"
                  icon={ShieldOffIcon}
                  title="Turn off two-factor authentication?"
                  description={`${user.name} will sign in without a code, and their authenticator and backup codes stop working.`}
                  confirmLabel="Turn off"
                  destructive
                  pending={disableTwoFactor.isPending}
                  onConfirm={() => disableTwoFactor.mutateAsync({ id: user.id })}
                />
              )
            }
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sessions</CardTitle>
          <CardDescription>Devices this user is signed in on.</CardDescription>
        </CardHeader>
        <CardContent>
          <SettingRow
            icon={LogOutIcon}
            title="Sign out everywhere"
            description="End every session, so they have to sign in again on each device."
            action={
              <ConfirmButton
                label="Sign out all"
                icon={LogOutIcon}
                title={`Sign ${user.name} out everywhere?`}
                description="Every device they're signed in on is signed out right away."
                confirmLabel="Sign out all"
                pending={revokeSessions.isPending}
                onConfirm={() => revokeSessions.mutateAsync({ id: user.id })}
              />
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
