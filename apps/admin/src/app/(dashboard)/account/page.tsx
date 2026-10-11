import type { Metadata } from "next";
import { ProfileOverview } from "@/features/account/components/profile-overview";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  // The dashboard layout has already redirected signed-out visitors
  const session = await getSession();

  return <ProfileOverview user={session!.user} />;
}
