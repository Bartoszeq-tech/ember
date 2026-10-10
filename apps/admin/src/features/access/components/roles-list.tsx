"use client";

import { ErrorAlert } from "@/components/shared/error-alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/trpc/client";

export function RolesList() {
  const roles = trpc.roles.list.useQuery();

  if (roles.error) {
    return <ErrorAlert error={roles.error} />;
  }

  if (roles.isPending) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <Skeleton key={index} className="h-36 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {roles.data.map((role) => (
        <Card key={role.id}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {role.name}
              {role.system && <Badge variant="secondary">Built-in</Badge>}
            </CardTitle>
            <CardDescription>{role.description || <code className="font-mono">{role.key}</code>}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5">
            {role.permissions.map((permission) => (
              <Badge key={permission} variant="outline" className="font-mono">
                {permission === "*" ? "All permissions" : permission}
              </Badge>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
