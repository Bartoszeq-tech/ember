"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeftIcon, LinkIcon, LockKeyholeIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ErrorAlert } from "@/components/shared/error-alert";
import { FormInput } from "@/components/shared/form-input";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth/client";
import { authRoutes } from "@/lib/auth/routes";
import { resetPasswordSchema, type ResetPasswordValues } from "../schemas";
import { AuthHeading } from "./auth-heading";

function InvalidLink() {
  return (
    <div className="flex flex-1 flex-col justify-between gap-10">
      <AuthHeading
        icon={<LinkIcon />}
        title="Link expired"
        description="This password reset link is invalid or has already been used. Request a new one to continue."
      />
      <div className="flex flex-col gap-2">
        <Button size="lg" className="w-full" nativeButton={false} render={<Link href={authRoutes.forgotPassword} />}>
          Request a new link
        </Button>
        <Button variant="ghost" className="w-full" nativeButton={false} render={<Link href={authRoutes.login} />}>
          <ArrowLeftIcon />
          Back to sign in
        </Button>
      </div>
    </div>
  );
}

type ResetPasswordFormProps = {
  token?: string;
  error?: string;
};

export function ResetPasswordForm({ token, error: linkError }: ResetPasswordFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  if (!token || linkError) {
    return <InvalidLink />;
  }

  async function onSubmit({ password }: ResetPasswordValues) {
    setError(null);

    const { error: resetError } = await authClient.resetPassword({ newPassword: password, token });

    if (resetError) {
      setError(resetError.message ?? "Could not reset your password");
      return;
    }

    toast.success("Password updated", { description: "Sign in with your new password." });
    router.replace(authRoutes.login);
  }

  const isSubmitting = form.formState.isSubmitting;

  return (
    <div className="flex flex-col gap-6">
      <AuthHeading
        icon={<LockKeyholeIcon />}
        title="New password"
        description="Choose a new password. You'll be signed out of all other devices."
      />

      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          {error && <ErrorAlert message={error} />}
          <FormInput
            control={form.control}
            name="password"
            label="New password"
            type="password"
            autoComplete="new-password"
            description="At least 8 characters."
            autoFocus
          />
          <FormInput
            control={form.control}
            name="confirmPassword"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
          />
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Spinner />}
            Reset password
          </Button>
        </FieldGroup>
      </form>
    </div>
  );
}
