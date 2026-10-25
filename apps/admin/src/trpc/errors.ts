import { TRPCClientError } from "@trpc/client";
import type { AppRouter } from "@anymatch/api/router";

type ErrorCode = "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT";

export function hasErrorCode(error: unknown, code: ErrorCode): boolean {
  return error instanceof TRPCClientError && (error as TRPCClientError<AppRouter>).data?.code === code;
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
