import type { Metadata } from "next";
import { AcceptInvitationForm } from "@/features/auth/components/accept-invitation-form";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Accept invitation" };

type InvitePageProps = {
  searchParams: Promise<{ token?: string }>;
};

export default async function InvitePage({ searchParams }: InvitePageProps) {
  const [{ token }, session] = await Promise.all([searchParams, getSession()]);
  return <AcceptInvitationForm token={token} signedInAs={session?.user.name ?? null} />;
}
