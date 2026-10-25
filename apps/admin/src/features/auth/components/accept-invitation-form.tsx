"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { isLocale } from "@anymatch/i18n";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeftIcon, InfoIcon, LinkIcon, MailOpenIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ErrorAlert } from "@/components/shared/error-alert";
import { FormInput } from "@/components/shared/form-input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { usersPath } from "@/config/navigation";
import { setLocale } from "@/i18n/actions";
import { authClient } from "@/lib/auth/client";
import { authRoutes, homeRoute } from "@/lib/auth/routes";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { RouterOutputs } from "@/trpc/types";
import { acceptInvitationSchema, type AcceptInvitationValues } from "../schemas";
import { AuthHeading } from "./auth-heading";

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
};

export function AcceptInvitationForm({ token, signedInAs }: AcceptInvitationFormProps) {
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

  return <InvitationForm token={token} invitation={preview.data} signedInAs={signedInAs} />;
}

type InvitationFormProps = {
  token: string;
  invitation: InvitationPreview;
  signedInAs: string | null;
};

function InvitationForm({ token, invitation, signedInAs }: InvitationFormProps) {
  const router = useRouter();

  const form = useForm<AcceptInvitationValues>({
    resolver: zodResolver(acceptInvitationSchema),
    defaultValues: {
      firstName: invitation.firstName,
      lastName: invitation.lastName,
      password: "",
      confirmPassword: "",
    },
  });

  const accept = trpc.invitations.accept.useMutation();

  async function onSubmit({ firstName, lastName, password }: AcceptInvitationValues) {
    let account: { email: string; locale: string };
    try {
      account = await accept.mutateAsync({ token, firstName, lastName, password });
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
        title="Join AnyMatch"
        description="You've been invited to AnyMatch. Set up your account to get started."
      />

      {signedInAs && (
        <Alert>
          <InfoIcon />
          <AlertDescription>
            You&apos;re signed in as {signedInAs}. The account will be created, and you&apos;ll stay signed in as
            yourself.
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          {accept.error && <ErrorAlert title="Couldn't create your account" error={accept.error} />}

          <Field>
            <FieldLabel htmlFor="invite-email">Email</FieldLabel>
            <Input id="invite-email" value={invitation.email} disabled readOnly />
          </Field>
          <Field>
            <FieldLabel htmlFor="invite-username">Username</FieldLabel>
            <Input id="invite-username" value={invitation.username} disabled readOnly />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput control={form.control} name="firstName" label="First name" autoComplete="given-name" />
            <FormInput control={form.control} name="lastName" label="Last name" autoComplete="family-name" />
          </div>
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
        </FieldGroup>
      </form>
    </div>
  );
}
