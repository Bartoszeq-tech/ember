import type { Metadata } from "next";
import { SecurityOverview } from "@/features/account/components/security-overview";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Security" };

export default async function SecurityPage() {
  const session = await getSession();

  return <SecurityOverview email={session!.user.email} />;
}
