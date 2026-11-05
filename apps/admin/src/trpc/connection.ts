import { onlineManager } from "@tanstack/react-query";
import { TRPCClientError, type TRPCLink } from "@trpc/client";
import { observable } from "@trpc/server/observable";
import type { AppRouter } from "@anymatch/api/router";

const RETRY_DELAYS = [1_000, 2_000, 5_000];

let checking = false;

export function isConnectionError(error: unknown): boolean {
  return error instanceof TRPCClientError && !error.data;
}

async function isApiReachable(): Promise<boolean> {
  try {
    const response = await fetch("/api/health", { cache: "no-store" });
    return response.ok;
  } catch {
    return false;
  }
}

export async function checkConnection() {
  if (checking) return;
  checking = true;

  for (let attempt = 0; !(await isApiReachable()); attempt++) {
    onlineManager.setOnline(false);
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS[Math.min(attempt, RETRY_DELAYS.length - 1)]));
  }

  onlineManager.setOnline(true);
  checking = false;
}

export function watchConnection() {
  onlineManager.setEventListener(() => {
    window.addEventListener("online", checkConnection);
    window.addEventListener("offline", checkConnection);
    return () => {
      window.removeEventListener("online", checkConnection);
      window.removeEventListener("offline", checkConnection);
    };
  });
}

export const subscriptionConnectionLink: TRPCLink<AppRouter> = () => ({ next, op }) =>
  observable((observer) =>
    next(op).subscribe({
      next(value) {
        const { result } = value;
        if ("type" in result && result.type === "state" && result.state === "connecting" && result.error) {
          void checkConnection();
        }
        observer.next(value);
      },
      error: (error) => observer.error(error),
      complete: () => observer.complete(),
    }),
  );
