"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ErrorAlert } from "@/components/shared/error-alert";
import { FormInput } from "@/components/shared/form-input";
import { Button } from "@/components/ui/button";
import { FieldGroup, FieldSeparator } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth/client";
import { authRoutes, homeRoute } from "@/lib/auth/routes";
import { loginSchema, type LoginValues } from "../schemas";
import { AuthHeading } from "./auth-heading";
import { SocialSignIn } from "./social-sign-in";

const oauthErrorMessages: Record<string, string> = {
  signup_disabled:
    "No matching account. Social login only works for existing admins with a verified matching email.",
  account_not_linked: "This social account isn't linked to an admin account.",
  ACCOUNT_SUSPENDED: "This account is suspended. Contact an administrator.",
};

function describeOAuthError(code: string) {
  return oauthErrorMessages[code] ?? `Sign in failed (${code.replaceAll("_", " ")}).`;
}

export function LoginForm({ oauthError }: { oauthError?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(oauthError ? describeOAuthError(oauthError) : null);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "" },
  });

  async function onSubmit({ identifier, password }: LoginValues) {
    setError(null);

    const { data, error: signInError } = identifier.includes("@")
      ? await authClient.signIn.email({ email: identifier, password })
      : await authClient.signIn.username({ username: identifier, password });

    if (signInError) {
      setError(signInError.message ?? "Sign in failed");
      return;
    }

    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) {
      router.push(authRoutes.twoFactor);
      return;
    }

    router.replace(homeRoute);
    router.refresh();
  }

  const isSubmitting = form.formState.isSubmitting;

  return (
    <div className="flex flex-col gap-6">
      <AuthHeading title="Welcome back" description="Sign in to manage your tournaments." />

      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          {error && <ErrorAlert title="Couldn't sign you in" message={error} />}

          <FormInput
            control={form.control}
            name="identifier"
            label="Email or username"
            type="text"
            autoComplete="username"
            placeholder="admin@example.com"
            autoFocus
          />
          <FormInput
            control={form.control}
            name="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            labelAddon={
              <Link
                href={authRoutes.forgotPassword}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Forgot password?
              </Link>
            }
          />

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Spinner />}
            {isSubmitting ? "Signing in…" : "Sign in"}
          </Button>

          <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
            Or continue with
          </FieldSeparator>

          <SocialSignIn disabled={isSubmitting} onError={setError} />
        </FieldGroup>
      </form>
    </div>
  );
}
