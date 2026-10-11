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
    <main className="flex min-h-svh flex-col items-center bg-background p-4 sm:p-8 sm:pb-6">
      <div className="flex w-full flex-1 items-center justify-center">
        <div className="grid w-full max-w-4xl overflow-hidden border bg-card md:grid-cols-2">
          <div className="flex flex-col justify-center p-6 sm:p-10">{children}</div>

          <AuthShowcase className="hidden md:flex" />
        </div>
      </div>

      <footer className="pt-6 text-xs text-muted-foreground">
        <a
          href="https://anymatch.app"
          target="_blank"
          rel="noreferrer"
          className="transition-colors hover:text-foreground"
        >
          © {new Date().getFullYear()} AnyMatch
        </a>
      </footer>
    </main>
  );
}
