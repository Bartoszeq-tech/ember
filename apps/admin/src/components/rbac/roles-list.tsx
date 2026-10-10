"use client";

import { trpc } from "@/trpc/client";
import { Section } from "../section";

export function RolesList() {
  const roles = trpc.roles.list.useQuery();

  return (
    <Section title="Roles">
      {roles.isLoading && <p className="mt-4">Loading…</p>}
      {roles.error && <p className="mt-4 text-sm text-destructive">{roles.error.message}</p>}

      <ul className="mt-4 space-y-2">
        {roles.data?.map((role) => (
          <li key={role.id} className="border-b border-border py-2">
            <div>
              <span className="font-medium">{role.name}</span>{" "}
              <span className="text-muted-foreground">
                {role.key}
                {role.system && " · built-in"}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">{role.description}</p>
            <div className="mt-1 flex flex-wrap gap-2 font-mono text-xs">
              {role.permissions.map((permission) => (
                <span key={permission} className="bg-muted px-1.5 py-0.5">
                  {permission}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
