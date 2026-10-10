import { headers } from "next/headers";
import { apiUrl } from "@/lib/env";

export async function getSession() {
  const headerStore = await headers();
  const cookie = headerStore.get("cookie") ?? "";

  const response = await fetch(`${apiUrl}/api/auth/get-session`, {
    headers: { cookie },
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  const session = (await response.json()) as {
    user: { id: string; email: string; name: string };
    session: { id: string };
  } | null;

  if (!session?.user) {
    return null;
  }

  return session;
}
