import { redirect } from "next/navigation";
import { homeRoute } from "@/lib/auth/routes";
import { getSession } from "@/lib/auth/session";

export default async function GuestLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  if (session) {
    redirect(homeRoute);
  }

  return children;
}
