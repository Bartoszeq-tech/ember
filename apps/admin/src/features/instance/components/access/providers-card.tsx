"use client";

import { useState } from "react";
import { PencilIcon, PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { oauthProviders } from "@/features/auth/providers";
import { getErrorMessage } from "@/trpc/errors";
import { ProviderDialog } from "./provider-dialog";
import { useSaveProvider, type AccessProvider } from "./use-access";

function describe({ config, connectedUsers }: AccessProvider) {
  if (!config) return "Not set up";
  if (!config.secretReadable) return "The saved client secret can't be read any more. Enter it again.";
  const people = `${connectedUsers} ${connectedUsers === 1 ? "person" : "people"} connected`;
  const where = config.url ?? config.tenantId;
  return where ? `${people} · ${where.replace(/^https?:\/\//, "")}` : people;
}

function ProviderRow({ provider, onEdit }: { provider: AccessProvider; onEdit: () => void }) {
  const { label, icon: Icon } = oauthProviders[provider.id];
  const { config } = provider;
  const save = useSaveProvider();

  function toggle(enabled: boolean) {
    if (!config) return;
    save.mutate(
      {
        provider: provider.id,
        enabled,
        clientId: config.clientId,
        tenantId: config.tenantId ?? undefined,
        url: config.url ?? undefined,
      },
      {
        onSuccess: () => toast.success(`${label} sign-in turned ${enabled ? "on" : "off"}`),
        onError: (error) => toast.error(`Couldn't change ${label}`, { description: getErrorMessage(error) }),
      },
    );
  }

  return (
    <li className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0 sm:gap-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted [&_svg]:size-5">
        <Icon />
      </span>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex items-center gap-2 text-sm font-medium">
          {label}
          {config && !config.secretReadable && <Badge variant="warning">Needs attention</Badge>}
        </span>
        <span className="truncate text-xs text-muted-foreground">{describe(provider)}</span>
      </div>
      {config ? (
        <>
          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${label}`} onClick={onEdit}>
            <PencilIcon />
          </Button>
          <Switch
            aria-label={`Sign in with ${label}`}
            checked={save.isPending ? save.variables.enabled : config.enabled}
            disabled={save.isPending || !config.secretReadable}
            onCheckedChange={toggle}
          />
        </>
      ) : (
        <Button variant="outline" size="sm" aria-label={`Set up ${label}`} onClick={onEdit}>
          <PlusIcon />
          Set up
        </Button>
      )}
    </li>
  );
}

export function ProvidersCard({ providers }: { providers: AccessProvider[] }) {
  const [editing, setEditing] = useState<AccessProvider | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sign-in providers</CardTitle>
        <CardDescription>
          Let people sign in with an account they already have. Changes apply right away, without a restart.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {providers.map((provider) => (
            <ProviderRow
              key={provider.id}
              provider={provider}
              onEdit={() => {
                setEditing(provider);
                setOpen(true);
              }}
            />
          ))}
        </ul>
      </CardContent>
      {editing && <ProviderDialog key={editing.id} provider={editing} open={open} onOpenChange={setOpen} />}
    </Card>
  );
}
