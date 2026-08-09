import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { OrgDemo } from "@/components/org-demo";
import { SignOutButton } from "@/components/sign-out-button";

export default async function HomePage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/auth/login");
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">AnyMatch</h1>
          <p className="mt-2 text-zinc-600">Minimal admin ↔ API boilerplate</p>
        </div>
        <SignOutButton />
      </div>

      <p className="mt-4 text-sm text-zinc-600">
        Signed in as{" "}
        <span className="font-medium text-zinc-900">{session.user.email}</span>
      </p>

      <OrgDemo />
    </main>
  );
}
