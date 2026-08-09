"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();

  return (
    <button
      type="button"
      className="border border-zinc-300 px-3 py-1.5 text-sm"
      onClick={async () => {
        await authClient.signOut();
        router.replace("/auth/login");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
