"use client";

import { useEffect, useState } from "react";
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, httpSubscriptionLink, loggerLink, splitLink } from "@trpc/client";
import { authRoutes } from "@/lib/auth/routes";
import { CLIENT_ID_HEADER } from "@ember/contracts";
import { trpc } from "./client";
import { clientId } from "./client-id";
import { checkConnection, isConnectionError, subscriptionConnectionLink, watchConnection } from "./connection";
import { hasErrorCode } from "./errors";

const NON_RETRYABLE = ["UNAUTHORIZED", "FORBIDDEN", "NOT_FOUND"] as const;

function createQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({
      onError(error) {
        if (isConnectionError(error)) {
          void checkConnection();
        }
        // The session expired or was revoked while the app was open
        if (hasErrorCode(error, "UNAUTHORIZED")) {
          window.location.assign(authRoutes.login);
        }
      },
    }),
    mutationCache: new MutationCache({
      onError(error) {
        if (isConnectionError(error)) {
          void checkConnection();
        }
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Data may have changed while the API was unreachable
        refetchOnReconnect: "always",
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
        loggerLink({
          enabled: () => process.env.NODE_ENV === "development",
        }),
        splitLink({
          condition: (op) => op.type === "subscription",
          true: [
            subscriptionConnectionLink,
            httpSubscriptionLink({
              url: "/trpc",
              eventSourceOptions: { withCredentials: true },
            }),
          ],
          false: httpBatchLink({
            url: "/trpc",
            headers: { [CLIENT_ID_HEADER]: clientId },
            fetch(url, options) {
              return fetch(url, {
                ...options,
                credentials: "include",
              });
            },
          }),
        }),
      ],
    }),
  );

  useEffect(watchConnection, []);

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </trpc.Provider>
  );
}
