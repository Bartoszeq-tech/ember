import { redirect } from "next/navigation";
import { AuthShowcase } from "@/features/auth/components/auth-showcase";
import { homeRoute } from "@/lib/auth/routes";
import { getSession } from "@/lib/auth/session";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  if (session) {
    redirect(homeRoute);
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-4 sm:p-8">
      <div className="grid w-full max-w-4xl overflow-hidden border bg-card md:grid-cols-2">
        <div className="flex flex-col justify-center p-6 sm:p-10">{children}</div>

        <AuthShowcase className="hidden md:flex" />
      </div>
    </main>
  );
}
