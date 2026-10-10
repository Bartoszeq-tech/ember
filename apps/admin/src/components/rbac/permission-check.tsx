"use client";

import { useState } from "react";
import { trpc } from "@/trpc/client";
import { Section } from "../section";

const selectClassName = "border border-input bg-background px-3 py-2";

export function PermissionCheck() {
  const permissions = trpc.roles.permissions.useQuery();
  const tournaments = trpc.tournaments.list.useQuery();

  const [permission, setPermission] = useState("");
  const [tournamentId, setTournamentId] = useState("");

  const selected = permissions.data?.find((definition) => definition.key === permission);
  const result = trpc.me.can.useQuery(
    { permission, tournamentId: tournamentId || undefined },
    { enabled: Boolean(selected) },
  );

  return (
    <Section title="Check my access">
      <div className="mt-4 flex flex-col gap-3">
        <select className={selectClassName} value={permission} onChange={(e) => setPermission(e.target.value)}>
          <option value="">Choose a permission…</option>
          {permissions.data?.map((definition) => (
            <option key={definition.key} value={definition.key}>
              {definition.key} — {definition.description}
            </option>
          ))}
        </select>

        <select className={selectClassName} value={tournamentId} onChange={(e) => setTournamentId(e.target.value)}>
          <option value="">Whole instance</option>
          {tournaments.data?.map((tournament) => (
            <option key={tournament.id} value={tournament.id}>
              {tournament.name}
            </option>
          ))}
        </select>

        {selected && (
          <p className="text-sm">
            {result.isLoading && "Checking…"}
            {result.error && <span className="text-destructive">{result.error.message}</span>}
            {result.data !== undefined && (result.data ? "✅ Allowed" : "⛔ Denied")}
            {tournamentId && !selected.tournamentScoped && (
              <span className="block text-muted-foreground">
                This permission can only be granted instance-wide.
              </span>
            )}
          </p>
        )}
      </div>
    </Section>
  );
}
