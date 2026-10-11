"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ErrorAlert } from "@/components/shared/error-alert";
import { FormInput } from "@/components/shared/form-input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { authRoutes } from "@/lib/auth/routes";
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
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <CardContent>
        <FieldGroup>
          {changePassword.error && <ErrorAlert error={changePassword.error} />}
          <FormInput
            control={form.control}
            name="currentPassword"
            label="Current password"
            type="password"
            autoComplete="current-password"
          />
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
        </FieldGroup>
      </CardContent>
      <CardFooter className="mt-(--card-spacing) justify-end">
        <Button type="submit" disabled={changePassword.isPending}>
          {changePassword.isPending && <Spinner />}
          Update password
        </Button>
      </CardFooter>
    </form>
  );
}

// better-auth can't set a first password from the client, but completing a reset link adds one
function SetPasswordPrompt({ email }: { email: string }) {
  const sendLink = useSendSetPasswordLink();

  return (
    <>
      <CardContent className="grid gap-4">
        {sendLink.error && <ErrorAlert error={sendLink.error} />}
        <p className="text-sm text-muted-foreground">
          {sendLink.isSuccess ? (
            <>
              We sent a link to <span className="font-medium text-foreground">{email}</span>. Open it to choose
              your password.
            </>
          ) : (
            "You sign in with Discord or Twitch. Add a password to also sign in with your email or username."
          )}
        </p>
      </CardContent>
      <CardFooter className="justify-end">
        <Button
          variant="outline"
          disabled={sendLink.isPending || sendLink.isSuccess}
          onClick={() => sendLink.mutate({ email, redirectTo: authRoutes.resetPassword })}
        >
          {sendLink.isPending && <Spinner />}
          {sendLink.isSuccess ? "Link sent" : "Email me a link"}
        </Button>
      </CardFooter>
    </>
  );
}

function PasswordCardBody({ email }: { email: string }) {
  const hasPassword = useHasPassword();

  if (hasPassword.isPending) {
    return (
      <CardContent className="grid gap-4">
        <Skeleton className="h-9" />
        <Skeleton className="h-9" />
        <Skeleton className="h-9" />
      </CardContent>
    );
  }

  if (hasPassword.isError) {
    return (
      <CardContent>
        <ErrorAlert error={hasPassword.error} />
      </CardContent>
    );
  }

  return hasPassword.data ? <ChangePasswordForm /> : <SetPasswordPrompt email={email} />;
}

export function PasswordCard({ email }: { email: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Password</CardTitle>
        <CardDescription>Used to sign in with your email or username. Changing it signs out your other devices.</CardDescription>
      </CardHeader>
      <PasswordCardBody email={email} />
    </Card>
  );
}
