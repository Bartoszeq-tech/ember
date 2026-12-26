"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { isLocale } from "@ember/i18n";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeftIcon, LinkIcon, MailOpenIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ErrorAlert } from "@/components/shared/error-alert";
import { FormInput } from "@/components/shared/form-input";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel, FieldSeparator } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { usersPath } from "@/config/navigation";
import { setLocale } from "@/i18n/actions";
import { authClient } from "@/lib/auth/client";
import { authRoutes, homeRoute } from "@/lib/auth/routes";
import type { SignInOptions } from "@/lib/auth/sign-in-options";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { RouterOutputs } from "@/trpc/types";
import { describeOAuthError } from "../providers";
import { acceptInvitationSchema, type AcceptInvitationValues } from "../schemas";
import { AuthHeading } from "./auth-heading";
import { SocialSignIn } from "./social-sign-in";

type InvitationPreview = RouterOutputs["invitations"]["preview"];

function InvalidInvitation({ message }: { message: string }) {
  return (
    <div className="flex flex-1 flex-col justify-between gap-10">
      <AuthHeading icon={<LinkIcon />} title="Invitation unavailable" description={message} />
      <Button variant="ghost" className="w-full" nativeButton={false} render={<Link href={authRoutes.login} />}>
        <ArrowLeftIcon />
        Back to sign in
      </Button>
    </div>
  );
}

type AcceptInvitationFormProps = {
  token?: string;
  // Set when someone opens the link while signed in, e.g. an admin setting the account up for someone
  signedInAs: string | null;
  options: SignInOptions;
  oauthError?: string;
};

export function AcceptInvitationForm({ token, ...props }: AcceptInvitationFormProps) {
  const preview = trpc.invitations.preview.useQuery({ token: token ?? "" }, { enabled: !!token, retry: false });

  if (!token) {
    return <InvalidInvitation message="This invitation link is incomplete. Open it again from your email." />;
  }

  if (preview.error) {
    return <InvalidInvitation message={getErrorMessage(preview.error, "This invitation can't be used.")} />;
  }

  if (preview.isPending) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-16" />
        <Skeleton className="h-80" />
      </div>
    );
  }

  return <InvitationForm token={token} invitation={preview.data} {...props} />;
}

type InvitationFormProps = {
  token: string;
  invitation: InvitationPreview;
  signedInAs: string | null;
  options: SignInOptions;
  oauthError?: string;
};

function InvitationForm({ token, invitation, signedInAs, options, oauthError }: InvitationFormProps) {
  const router = useRouter();
  const [providerError, setProviderError] = useState<string | null>(oauthError ? describeOAuthError(oauthError) : null);
  // Joining with a provider signs in as the new person, which would replace the session of whoever opened the link
  const providers = signedInAs ? [] : options.providers;

  const form = useForm<AcceptInvitationValues>({
    resolver: zodResolver(acceptInvitationSchema),
    defaultValues: {
      name: invitation.name,
      password: "",
      confirmPassword: "",
    },
  });

  const accept = trpc.invitations.accept.useMutation();

  async function onSubmit({ name, password }: AcceptInvitationValues) {
    let account: { email: string; locale: string };
    try {
      account = await accept.mutateAsync({ token, name, password });
    } catch {
      return;
    }
    const { email, locale } = account;

    if (signedInAs) {
      toast.success(`Created the account for ${email}`, { description: `You're still signed in as ${signedInAs}.` });
      router.replace(usersPath);
      return;
    }

    const { error } = await authClient.signIn.email({ email, password });
    if (error) {
      toast.success("Account created", { description: "Sign in with your new password." });
      router.replace(authRoutes.login);
      return;
    }

    if (isLocale(locale)) {
      await setLocale(locale);
    }
    router.replace(homeRoute);
    router.refresh();
  }

  const isSubmitting = form.formState.isSubmitting;

  return (
    <div className="flex flex-col gap-6">
      <AuthHeading
        icon={<MailOpenIcon />}
        title="Join Ember"
        description={
          <>
            Hi <strong className="font-semibold text-foreground">{invitation.username}</strong>, you&apos;ve been
            invited to Ember. Set up your account to get started.
          </>
        }
      />

      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          {accept.error && <ErrorAlert title="Couldn't create your account" error={accept.error} />}
          {providerError && !accept.error && <ErrorAlert title="Couldn't create your account" message={providerError} />}

          <Field>
            <FieldLabel htmlFor="invite-email">Email</FieldLabel>
            <Input id="invite-email" value={invitation.email} disabled readOnly />
          </Field>
          {options.password && (
            <>
              <FormInput control={form.control} name="name" label="Display name" autoComplete="name" />
              <FormInput
                control={form.control}
                name="password"
                label="Password"
                type="password"
                autoComplete="new-password"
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
                Create account
              </Button>
            </>
          )}

          {options.password && providers.length > 0 && (
            <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">Or join with</FieldSeparator>
          )}
          {providers.length > 0 && (
            <div className="grid gap-2">
              <SocialSignIn
                providers={providers}
                errorPath={`${authRoutes.invite}?token=${encodeURIComponent(token)}`}
                disabled={isSubmitting}
                onStart={async () => {
                  if (isLocale(invitation.locale)) await setLocale(invitation.locale);
                }}
                onError={setProviderError}
              />
              <p className="text-xs text-muted-foreground">Pick the account that uses {invitation.email}.</p>
            </div>
          )}
          {!options.password && providers.length === 0 && (
            <p className="text-sm text-muted-foreground">
              This instance signs people in with a provider. Open the link while signed out to join.
            </p>
          )}
        </FieldGroup>
      </form>
    </div>
  );
}
