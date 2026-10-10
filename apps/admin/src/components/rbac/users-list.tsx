"use client";

import { trpc } from "@/trpc/client";
import { Section } from "../section";

export function UsersList() {
  const users = trpc.users.list.useQuery(undefined, { retry: false });

  return (
    <Section title="Users & roles">
      {users.isLoading && <p className="mt-4">Loading…</p>}
      {users.error && <p className="mt-4 text-sm text-destructive">{users.error.message}</p>}

      <ul className="mt-4 space-y-2">
        {users.data?.map((user) => (
          <li key={user.id} className="border-b border-border py-2">
            <div>
              <span className="font-medium">{user.name}</span>{" "}
              <span className="text-muted-foreground">{user.email}</span>
            </div>
            <div className="mt-1 flex flex-wrap gap-2 text-xs">
              {user.roles.length === 0 && <span className="text-muted-foreground">No roles</span>}
              {user.roles.map((role) => (
                <span key={role.assignmentId} className="border border-border px-2 py-0.5">
                  {role.name}
                  <span className="text-muted-foreground">
                    {role.tournament ? ` · ${role.tournament.name}` : " · instance"}
                  </span>
                </span>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
