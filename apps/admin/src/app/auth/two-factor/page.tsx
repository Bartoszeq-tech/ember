import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { TwoFactorForm } from "@/features/auth/components/two-factor-form";
import { authRoutes } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Two-factor authentication" };

const pendingTwoFactorCookies = ["better-auth.two_factor", "__Secure-better-auth.two_factor"];

export default async function TwoFactorPage() {
  const cookieStore = await cookies();

  if (!pendingTwoFactorCookies.some((name) => cookieStore.has(name))) {
    redirect(authRoutes.login);
  }

  return <TwoFactorForm />;
}
