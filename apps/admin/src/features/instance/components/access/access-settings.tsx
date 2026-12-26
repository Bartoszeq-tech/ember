"use client";

import { ErrorAlert } from "@/components/shared/error-alert";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/trpc/client";
import { ProvidersCard } from "./providers-card";
import { SignInCard } from "./sign-in-card";

export function AccessSettings() {
  const access = trpc.instance.access.useQuery();

  if (access.error) {
    return <ErrorAlert error={access.error} />;
  }
  if (!access.data) {
    return (
      <>
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-44 rounded-xl" />
      </>
    );
  }

  return (
    <>
      <ProvidersCard providers={access.data.providers} />
      <SignInCard access={access.data} />
    </>
  );
}
