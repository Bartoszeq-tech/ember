"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { BanIcon, RotateCcwIcon, Trash2Icon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  updateUserEmailInput,
  updateUserProfileInput,
  type UpdateUserEmailInput,
  type UpdateUserProfileInput,
} from "@anymatch/contracts";
import { ErrorAlert } from "@/components/shared/error-alert";
import { FormInput } from "@/components/shared/form-input";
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
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { usersPath } from "@/config/navigation";
import { authClient } from "@/lib/auth/client";
import { userHandle } from "@/lib/users";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { UserDetail } from "@/trpc/types";
import { useUser } from "./user-boundary";

function FormActions({ dirty, pending, onReset }: { dirty: boolean; pending: boolean; onReset: () => void }) {
  return (
    <div className="flex justify-end gap-2">
      <Button type="button" variant="outline" disabled={!dirty || pending} onClick={onReset}>
        Reset
      </Button>
      <Button type="submit" disabled={!dirty || pending}>
        {pending && <Spinner />}
        Save changes
      </Button>
    </div>
  );
}

function ProfileCard({ user }: { user: UserDetail }) {
  const utils = trpc.useUtils();
  const defaultValues = { name: user.name, username: userHandle(user) ?? "" };
  const form = useForm<UpdateUserProfileInput>({
    resolver: zodResolver(updateUserProfileInput),
    defaultValues,
  });

  const update = trpc.users.updateProfile.useMutation({
    onSuccess: async () => {
      await utils.users.invalidate();
      toast.success("Profile updated");
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>How this user appears across the admin panel. The username also signs them in.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={form.handleSubmit((values) => update.mutate({ id: user.id, ...values }))}
          noValidate
          className="grid gap-5"
        >
          <FieldGroup>
            {update.error && <ErrorAlert error={update.error} />}
            <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
              <FormInput control={form.control} name="name" label="Display name" autoComplete="off" />
              <FormInput
                control={form.control}
                name="username"
                label="Username"
                autoComplete="off"
              />
            </div>
          </FieldGroup>
          <FormActions dirty={form.formState.isDirty} pending={update.isPending} onReset={() => form.reset(defaultValues)} />
        </form>
      </CardContent>
    </Card>
  );
}

function EmailCard({ user }: { user: UserDetail }) {
  const utils = trpc.useUtils();
  const form = useForm<UpdateUserEmailInput>({
    resolver: zodResolver(updateUserEmailInput),
    defaultValues: { email: user.email },
  });

  const update = trpc.users.updateEmail.useMutation({
    onSuccess: async (_, { email }) => {
      await utils.users.invalidate();
      toast.success("Email address changed", { description: `They now sign in with ${email}.` });
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Email address
          {!user.emailVerified && <Badge variant="destructive">Unverified</Badge>}
        </CardTitle>
        <CardDescription>
          Where they sign in and receive mail. The change applies right away, without a confirmation email.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={form.handleSubmit((values) => update.mutate({ id: user.id, ...values }))}
          noValidate
          className="grid gap-5"
        >
          <FieldGroup>
            {update.error && <ErrorAlert error={update.error} />}
            <FormInput control={form.control} name="email" label="Email" type="email" autoComplete="off" />
          </FieldGroup>
          <FormActions
            dirty={form.formState.isDirty}
            pending={update.isPending}
            onReset={() => form.reset({ email: user.email })}
          />
        </form>
      </CardContent>
    </Card>
  );
}

function DeleteUserDialog({
  user,
  open,
  onOpenChange,
}: {
  user: UserDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [confirmation, setConfirmation] = useState("");
  const expected = userHandle(user) ?? user.email;

  const deleteUser = trpc.users.delete.useMutation({
    onSuccess: async () => {
      toast.success(`Deleted ${user.name}`);
      onOpenChange(false);
      router.push(usersPath);
      await Promise.all([utils.users.list.invalidate(), utils.roles.list.invalidate()]);
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not delete the user")),
  });

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setConfirmation("");
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {user.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            Their account, sign-in methods, sessions and role assignments are removed for good. This can't be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="delete-user-confirmation" className="text-sm font-normal text-muted-foreground">
            Type <span className="font-mono font-medium text-foreground">{expected}</span> to confirm
          </Label>
          <Input
            id="delete-user-confirmation"
            value={confirmation}
            autoComplete="off"
            onChange={(event) => setConfirmation(event.target.value)}
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={confirmation.trim() !== expected || deleteUser.isPending}
            onClick={() => deleteUser.mutate({ id: user.id })}
          >
            {deleteUser.isPending && <Spinner />}
            Delete user
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const suspendedFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

function SuspendUserDialog({
  user,
  open,
  onOpenChange,
}: {
  user: UserDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const utils = trpc.useUtils();
  const [reason, setReason] = useState("");

  const suspend = trpc.users.suspend.useMutation({
    onSuccess: async () => {
      await utils.users.invalidate();
      toast.success(`Suspended ${user.name}`, { description: "They've been signed out everywhere." });
      onOpenChange(false);
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not suspend the user")),
  });

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setReason("");
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Suspend {user.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            They're signed out everywhere and can't sign in until you reactivate them. Their roles and history stay.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="suspend-user-reason" className="text-sm font-normal text-muted-foreground">
            Reason <span className="text-muted-foreground/70">(optional, only visible to admins)</span>
          </Label>
          <Input
            id="suspend-user-reason"
            value={reason}
            maxLength={500}
            autoComplete="off"
            onChange={(event) => setReason(event.target.value)}
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={suspend.isPending}
            onClick={() => suspend.mutate({ id: user.id, reason })}
          >
            {suspend.isPending && <Spinner />}
            Suspend
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function SuspensionRow({ user, isSelf }: { user: UserDetail; isSelf: boolean }) {
  const utils = trpc.useUtils();
  const [suspending, setSuspending] = useState(false);

  const unsuspend = trpc.users.unsuspend.useMutation({
    onSuccess: async () => {
      await utils.users.invalidate();
      toast.success(`Reactivated ${user.name}`, { description: "They can sign in again." });
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not reactivate the user")),
  });

  if (user.suspended) {
    const since = user.suspended.at ? ` since ${suspendedFormat.format(new Date(user.suspended.at))}` : "";
    return (
      <SettingRow
        icon={BanIcon}
        title="Account suspended"
        description={user.suspended.reason ? `Suspended${since}: ${user.suspended.reason}` : `Can't sign in${since}.`}
        action={
          <Button
            variant="outline"
            size="sm"
            disabled={unsuspend.isPending}
            onClick={() => unsuspend.mutate({ id: user.id })}
          >
            {unsuspend.isPending ? <Spinner /> : <RotateCcwIcon />}
            Reactivate
          </Button>
        }
      />
    );
  }

  return (
    <>
      <SettingRow
        icon={BanIcon}
        title="Suspend account"
        description={
          isSelf
            ? "You can't suspend your own account."
            : "Block sign-in and end their sessions, keeping roles and history."
        }
        action={
          <Button variant="destructive" size="sm" disabled={isSelf} onClick={() => setSuspending(true)}>
            <BanIcon />
            Suspend
          </Button>
        }
      />
      <SuspendUserDialog user={user} open={suspending} onOpenChange={setSuspending} />
    </>
  );
}

function DangerZoneCard({ user }: { user: UserDetail }) {
  const { data: session } = authClient.useSession();
  const [deleting, setDeleting] = useState(false);
  const isSelf = session?.user.id === user.id;

  return (
    <Card className="ring-destructive/30">
      <CardHeader>
        <CardTitle>Danger zone</CardTitle>
        <CardDescription>Actions that lock this user out.</CardDescription>
      </CardHeader>
      <CardContent className="divide-y">
        <SuspensionRow user={user} isSelf={isSelf} />
        <SettingRow
          icon={Trash2Icon}
          title="Delete user"
          description={
            isSelf
              ? "You can't delete your own account from here."
              : "Remove the account and all of its role assignments for good."
          }
          action={
            <Button variant="destructive" size="sm" disabled={isSelf} onClick={() => setDeleting(true)}>
              <Trash2Icon />
              Delete
            </Button>
          }
        />
      </CardContent>
      <DeleteUserDialog user={user} open={deleting} onOpenChange={setDeleting} />
    </Card>
  );
}

export function UserAccount() {
  const user = useUser();

  return (
    <div className="grid gap-6">
      {/* Keyed on the saved values so the forms remount from them after every save */}
      <ProfileCard key={`${user.name}:${userHandle(user)}`} user={user} />
      <EmailCard key={user.email} user={user} />
      <DangerZoneCard user={user} />
    </div>
  );
}
