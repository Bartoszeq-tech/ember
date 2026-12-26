"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { OAuthProvider } from "@ember/contracts";
import { toast } from "sonner";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { describeOAuthError, oauthProviders } from "@/features/auth/providers";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import { useConnectAccount, useDisconnectAccount, useLinkedAccounts, type LinkedAccount } from "../hooks/use-security";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

type ProviderRowProps = {
  id: OAuthProvider;
  account: LinkedAccount | undefined;
  enabled: boolean;
};

function ProviderRow({ id, account, enabled }: ProviderRowProps) {
  const { label, icon: Icon } = oauthProviders[id];
  const path = usePathname();
  const connect = useConnectAccount();
  const disconnect = useDisconnectAccount();

  return (
    <li className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0 sm:gap-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted [&_svg]:size-5">
        <Icon />
      </span>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-muted-foreground">
          {!account
            ? "Not connected"
            : enabled
              ? `Connected ${dateFormat.format(new Date(account.createdAt))}`
              : "Connected, but an administrator turned this provider off"}
        </span>
      </div>
      {account ? (
        <Button
          variant="outline"
          size="sm"
          aria-label={`Disconnect ${label}`}
          disabled={disconnect.isPending}
          onClick={() =>
            disconnect.mutate(
              { providerId: id, accountId: account.accountId },
              {
                onSuccess: () => toast.success(`${label} disconnected`),
                onError: (error) => toast.error(`Couldn't disconnect ${label}`, { description: getErrorMessage(error) }),
              },
            )
          }
        >
          {disconnect.isPending && <Spinner />}
          Disconnect
        </Button>
      ) : (
        <Button
          variant="outline"
          size="sm"
          aria-label={`Connect ${label}`}
          // Stays busy after success too: the browser is on its way to the provider
          disabled={connect.isPending || connect.isSuccess}
          onClick={() =>
            connect.mutate(
              { provider: id, path },
              { onError: (error) => toast.error(`Couldn't connect ${label}`, { description: getErrorMessage(error) }) },
            )
          }
        >
          {(connect.isPending || connect.isSuccess) && <Spinner />}
          Connect
        </Button>
      )}
    </li>
  );
}

export function ConnectedAccountsCard({ oauthError }: { oauthError?: string }) {
  const router = useRouter();
  const path = usePathname();
  const options = trpc.instance.signInOptions.useQuery();
  const accounts = useLinkedAccounts();

  // Coming back from the provider with a problem; the address is cleaned so a reload doesn't repeat it
  useEffect(() => {
    if (!oauthError) return;
    toast.error("Couldn't connect the account", { id: "oauth-error", description: describeOAuthError(oauthError) });
    router.replace(path);
  }, [oauthError, path, router]);

  const error = options.error ?? accounts.error;
  const enabled = options.data?.providers ?? [];
  const connected = accounts.data ?? [];
  const shown = (Object.keys(oauthProviders) as OAuthProvider[]).filter(
    (id) => enabled.includes(id) || connected.some((account) => account.providerId === id),
  );

  // Nothing to connect on instances that only use passwords
  if (options.data && accounts.data && shown.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Connected accounts</CardTitle>
        <CardDescription>Sign in with an account you already have. It can use a different email than this one.</CardDescription>
      </CardHeader>
      <CardContent>
        {error ? (
          <ErrorAlert error={error} />
        ) : !options.data || !accounts.data ? (
          <Skeleton className="h-10" />
        ) : (
          <ul className="divide-y">
            {shown.map((id) => (
              <ProviderRow
                key={id}
                id={id}
                enabled={enabled.includes(id)}
                account={connected.find((account) => account.providerId === id)}
              />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
