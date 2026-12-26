"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ErrorAlert } from "@/components/shared/error-alert";
import { FormInput } from "@/components/shared/form-input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { authRoutes } from "@/lib/auth/routes";
import { trpc } from "@/trpc/client";
import { useChangePassword, useHasPassword, useSendSetPasswordLink } from "../hooks/use-security";
import { changePasswordSchema, type ChangePasswordValues } from "../schemas";

function ChangePasswordForm() {
  const changePassword = useChangePassword();

  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  function onSubmit({ currentPassword, newPassword }: ChangePasswordValues) {
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          form.reset();
          toast.success("Password updated", { description: "Your other devices have been signed out." });
        },
      },
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-5">
      <FieldGroup>
        {changePassword.error && <ErrorAlert error={changePassword.error} />}
        <FormInput
          control={form.control}
          name="currentPassword"
          label="Current password"
          type="password"
          autoComplete="current-password"
        />
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
          <FormInput
            control={form.control}
            name="newPassword"
            label="New password"
            type="password"
            autoComplete="new-password"
            description="At least 8 characters."
          />
          <FormInput
            control={form.control}
            name="confirmPassword"
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
          />
        </div>
      </FieldGroup>
      <div className="flex flex-col sm:items-end">
        <Button type="submit" disabled={changePassword.isPending}>
          {changePassword.isPending && <Spinner />}
          Update password
        </Button>
      </div>
    </form>
  );
}

// For people who joined with a provider. The link proves they own the email, as there's no password to ask for
function SetPassword({ email }: { email: string }) {
  const send = useSendSetPasswordLink();

  if (send.isSuccess) {
    return (
      <p className="text-sm text-muted-foreground">
        We sent a link to <span className="font-medium text-foreground">{email}</span>. Open it to choose your password.
      </p>
    );
  }
  return (
    <div className="grid gap-4">
      {send.error && <ErrorAlert error={send.error} />}
      <Button
        className="justify-self-start"
        disabled={send.isPending}
        onClick={() => send.mutate({ email, redirectTo: authRoutes.resetPassword })}
      >
        {send.isPending && <Spinner />}
        Email me a link
      </Button>
    </div>
  );
}

export function PasswordCard({ email }: { email: string }) {
  const options = trpc.instance.signInOptions.useQuery();
  const hasPassword = useHasPassword();

  // Passwords are no use here while the instance only allows providers
  if (options.data && !options.data.password) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Password</CardTitle>
        <CardDescription>
          {hasPassword.data === false
            ? "You sign in with a connected account. Add a password to sign in with your email or username, too."
            : "Used to sign in with your email or username. Changing it signs out your other devices."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {hasPassword.error ? (
          <ErrorAlert error={hasPassword.error} />
        ) : hasPassword.data === undefined ? (
          <Skeleton className="h-40" />
        ) : hasPassword.data ? (
          <ChangePasswordForm />
        ) : (
          <SetPassword email={email} />
        )}
      </CardContent>
    </Card>
  );
}
