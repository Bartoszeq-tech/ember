import type { Metadata } from "next";
import { AcceptInvitationForm } from "@/features/auth/components/accept-invitation-form";
import { getSession } from "@/lib/auth/session";
import { getSignInOptions } from "@/lib/auth/sign-in-options";

export const metadata: Metadata = { title: "Accept invitation" };

type InvitePageProps = {
  searchParams: Promise<{ token?: string; error?: string }>;
};

export default async function InvitePage({ searchParams }: InvitePageProps) {
  const [{ token, error }, session, options] = await Promise.all([searchParams, getSession(), getSignInOptions()]);
  return (
    <AcceptInvitationForm token={token} signedInAs={session?.user.name ?? null} options={options} oauthError={error} />
  );
}
