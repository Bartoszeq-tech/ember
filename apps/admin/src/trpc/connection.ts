import { onlineManager } from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";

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
