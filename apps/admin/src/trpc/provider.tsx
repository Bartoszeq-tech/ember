"use client";

import { useState } from "react";
import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink } from "@trpc/client";
import { authRoutes } from "@/lib/auth/routes";
import { trpc } from "./client";
import { hasErrorCode } from "./errors";

const NON_RETRYABLE = ["UNAUTHORIZED", "FORBIDDEN", "NOT_FOUND"] as const;

function createQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({
      onError(error) {
        // The session expired or was revoked while the app was open
        if (hasErrorCode(error, "UNAUTHORIZED")) {
          window.location.assign(authRoutes.login);
        }
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failureCount, error) =>
          !NON_RETRYABLE.some((code) => hasErrorCode(error, code)) && failureCount < 2,
      },
    },
  });
}

export function TRPCProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(createQueryClient);
  const [trpcClient] = useState(() =>
    trpc.createClient({
      links: [
        httpBatchLink({
          url: "/trpc",
          fetch(url, options) {
            return fetch(url, {
              ...options,
              credentials: "include",
            });
          },
        }),
      ],
    }),
  );

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </trpc.Provider>
  );
}
