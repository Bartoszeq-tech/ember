"use client";

import { useState } from "react";
import { CircleAlertIcon, CircleCheckIcon, CircleXIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";

// Select values can't be empty, so this stands in for "no tournament"
const INSTANCE_SCOPE = "instance";

function CheckResult({ permission, tournamentId }: { permission: string; tournamentId?: string }) {
  const result = trpc.me.can.useQuery({ permission, tournamentId });

  if (result.isPending) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner /> Checking…
      </p>
    );
  }

  if (result.error) {
    return (
      <p className="flex items-center gap-2 text-sm text-destructive">
        <CircleAlertIcon className="size-4 shrink-0" /> {getErrorMessage(result.error)}
      </p>
    );
  }

  return result.data ? (
    <p className="flex items-center gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
      <CircleCheckIcon className="size-4" /> Allowed
    </p>
  ) : (
    <p className="flex items-center gap-2 text-sm font-medium text-destructive">
      <CircleXIcon className="size-4" /> Denied
    </p>
  );
}

export function PermissionCheck() {
  const permissions = trpc.roles.permissions.useQuery();
  const tournaments = trpc.tournaments.list.useQuery();

  const [permission, setPermission] = useState<string | null>(null);
  const [scope, setScope] = useState<string>(INSTANCE_SCOPE);

  const selected = permissions.data?.find((definition) => definition.key === permission);
  const tournamentId = scope === INSTANCE_SCOPE ? undefined : scope;

  const permissionItems = permissions.data?.map((definition) => ({ value: definition.key, label: definition.key }));
  const scopeItems = [
    { value: INSTANCE_SCOPE, label: "Whole instance" },
    ...(tournaments.data?.map((tournament) => ({ value: tournament.id, label: tournament.name })) ?? []),
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Check my access</CardTitle>
        <CardDescription>See whether your roles grant a permission, instance-wide or in one tournament.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup className="sm:flex-row">
          <Field>
            <FieldLabel>Permission</FieldLabel>
            <Select items={permissionItems} value={permission} onValueChange={setPermission}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose a permission" />
              </SelectTrigger>
              <SelectContent>
                {permissions.data?.map((definition) => (
                  <SelectItem key={definition.key} value={definition.key}>
                    <span className="font-mono text-xs">{definition.key}</span>
                    <span className="text-muted-foreground">{definition.description}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel>Scope</FieldLabel>
            <Select items={scopeItems} value={scope} onValueChange={(value) => setScope(value ?? INSTANCE_SCOPE)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {scopeItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </FieldGroup>

        {selected && (
          <div className="mt-6 space-y-1 rounded-lg border p-4">
            <CheckResult permission={selected.key} tournamentId={tournamentId} />
            {tournamentId && !selected.tournamentScoped && (
              <p className="text-sm text-muted-foreground">
                This permission can only be granted instance-wide.
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
