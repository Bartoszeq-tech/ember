import { siteConfig } from "@/config/site";
import { AuthShowcase } from "@/features/auth/components/auth-showcase";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-svh flex-col items-center bg-background p-4 sm:p-8 sm:pb-6">
      <div className="flex w-full flex-1 items-center justify-center">
        <div className="grid w-full max-w-4xl overflow-hidden border bg-card md:grid-cols-2">
          <div className="flex flex-col justify-center p-6 sm:p-10">{children}</div>

          <AuthShowcase className="hidden md:flex" />
        </div>
      </div>

      <footer className="pt-6 text-xs text-muted-foreground">
        © {new Date().getFullYear()} {siteConfig.name}
      </footer>
    </main>
  );
}
