import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/components/login-form";
import { getSignInOptions } from "@/lib/auth/sign-in-options";

export const metadata: Metadata = { title: "Sign in" };

type LoginPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [{ error }, options] = await Promise.all([searchParams, getSignInOptions()]);
  return <LoginForm options={options} oauthError={error} />;
}
