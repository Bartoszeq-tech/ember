import { apiUrl } from "@/lib/env";
import type { RouterOutputs } from "@/trpc/types";

export type SignInOptions = RouterOutputs["instance"]["signInOptions"];

// Read on the server, so the page arrives with the right buttons instead of shifting once they load
export async function getSignInOptions(): Promise<SignInOptions> {
  try {
    const response = await fetch(`${apiUrl}/trpc/instance.signInOptions`, { cache: "no-store" });
    if (response.ok) {
      const body = (await response.json()) as { result: { data: SignInOptions } };
      return body.result.data;
    }
  } catch {
    // Falls through: with the API down, the form says so when it's submitted
  }
  return { password: true, providers: [] };
}
