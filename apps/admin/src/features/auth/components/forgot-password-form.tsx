"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeftIcon, KeyRoundIcon, MailCheckIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { ErrorAlert } from "@/components/shared/error-alert";
import { FormInput } from "@/components/shared/form-input";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth/client";
import { authRoutes } from "@/lib/auth/routes";
import { forgotPasswordSchema, type ForgotPasswordValues } from "../schemas";
import { AuthHeading } from "./auth-heading";

function BackToLogin() {
  return (
    <Button variant="ghost" className="w-full" nativeButton={false} render={<Link href={authRoutes.login} />}>
      <ArrowLeftIcon />
      Back to sign in
    </Button>
  );
}

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit({ email }: ForgotPasswordValues) {
    setError(null);

    const { error: requestError } = await authClient.requestPasswordReset({
      email,
      redirectTo: authRoutes.resetPassword,
    });

    if (requestError) {
      setError(requestError.message ?? "Could not send the reset link");
      return;
    }

    setSentTo(email);
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-6">
        <AuthHeading
          icon={<MailCheckIcon />}
          title="Check your email"
          description={
            <>
              If an account exists for <span className="font-medium text-foreground">{sentTo}</span>, you&apos;ll
              receive a link to reset your password shortly.
            </>
          }
        />
        <div className="flex flex-col gap-2">
          <Button variant="outline" size="lg" className="w-full" onClick={() => setSentTo(null)}>
            Use a different email
          </Button>
          <BackToLogin />
        </div>
      </div>
    );
  }

  const isSubmitting = form.formState.isSubmitting;

  return (
    <div className="flex flex-col gap-6">
      <AuthHeading
        icon={<KeyRoundIcon />}
        title="Forgot password?"
        description="Enter your email and we'll send you a reset link."
      />

      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          {error && <ErrorAlert message={error} />}
          <FormInput
            control={form.control}
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="admin@example.com"
            autoFocus
          />
          <div className="mt-5 flex flex-col gap-2">
            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting && <Spinner />}
              {isSubmitting ? "Sending…" : "Send reset link"}
            </Button>
            <BackToLogin />
          </div>
        </FieldGroup>
      </form>
    </div>
  );
}
