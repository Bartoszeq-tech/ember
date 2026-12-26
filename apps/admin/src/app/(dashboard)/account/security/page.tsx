import type { Metadata } from "next";
import { SecurityOverview } from "@/features/account/components/security-overview";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Security" };

type SecurityPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function SecurityPage({ searchParams }: SecurityPageProps) {
  const [{ error }, session] = await Promise.all([searchParams, getSession()]);

  return <SecurityOverview email={session!.user.email} oauthError={error} />;
}
