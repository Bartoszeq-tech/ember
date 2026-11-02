import { cache } from "react";
import { headers } from "next/headers";
import { apiUrl } from "@/lib/env";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  image?: string | null;
  username?: string | null;
  displayUsername?: string | null;
  emailVerified?: boolean;
  twoFactorEnabled?: boolean | null;
  createdAt?: string;
};

export type Session = {
  user: SessionUser;
  session: { id: string };
};

export const getSession = cache(async (): Promise<Session | null> => {
  const headerStore = await headers();
  const cookie = headerStore.get("cookie") ?? "";

  const response = await fetch(`${apiUrl}/api/auth/get-session`, {
    headers: { cookie },
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  const session = (await response.json()) as Session | null;

  if (!session?.user) {
    return null;
  }

  return session;
});
