import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { authRoutes } from "@/lib/auth/routes";
import { getSignInOptions } from "@/lib/auth/sign-in-options";

export const metadata: Metadata = { title: "Forgot password" };

export default async function ForgotPasswordPage() {
  const { password } = await getSignInOptions();
  if (!password) {
    redirect(authRoutes.login);
  }
  return <ForgotPasswordForm />;
}
