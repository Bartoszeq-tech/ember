import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { TournamentDemo } from "@/components/tournament-demo";
import { SignOutButton } from "@/components/sign-out-button";
import { PermissionCheck } from "@/components/rbac/permission-check";
import { RolesList } from "@/components/rbac/roles-list";
import { UsersList } from "@/components/rbac/users-list";

export default async function HomePage() {
  const session = await getSession();

  if (!session) {
    redirect("/auth/login");
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">AnyMatch</h1>
          <p className="mt-2 text-muted-foreground">Minimal admin ↔ API boilerplate</p>
        </div>
        <SignOutButton />
      </div>

      <p className="mt-4 text-sm text-muted-foreground">
        Signed in as{" "}
        <span className="font-medium text-foreground">{session.user.email}</span>
      </p>

      <TournamentDemo />
      <PermissionCheck />
      <UsersList />
      <RolesList />
    </main>
  );
}
