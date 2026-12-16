import type { Metadata } from "next";
import { Overview } from "@/features/boards/components/overview";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const session = await getSession();
  const firstName = session!.user.name.trim().split(/\s+/)[0] || session!.user.name;

  return <Overview firstName={firstName} />;
}
