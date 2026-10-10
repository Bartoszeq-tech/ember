"use client";

import { useState } from "react";
import { trpc } from "@/trpc/client";

export function TournamentDemo() {
  const hello = trpc.hello.useQuery();
  const tournaments = trpc.tournaments.list.useQuery();
  const createTournament = trpc.tournaments.create.useMutation({
    onSuccess: () => tournaments.refetch(),
  });

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  return (
    <>
      <section className="mt-10">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          tRPC hello
        </h2>
        <p className="mt-2">
          {hello.isLoading && "Loading…"}
          {hello.error && `Error: ${hello.error.message}`}
          {hello.data && hello.data.message}
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Tournaments
        </h2>

        <form
          className="mt-4 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            createTournament.mutate({ name, slug });
            setName("");
            setSlug("");
          }}
        >
          <input
            className="border border-input bg-background px-3 py-2"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            className="border border-input bg-background px-3 py-2"
            placeholder="slug-example"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            required
          />
          <button
            type="submit"
            className="bg-primary px-3 py-2 text-primary-foreground disabled:opacity-50"
            disabled={createTournament.isPending}
          >
            {createTournament.isPending ? "Creating…" : "Create tournament"}
          </button>
          {createTournament.error && (
            <p className="text-sm text-destructive">{createTournament.error.message}</p>
          )}
        </form>

        <ul className="mt-6 space-y-2">
          {tournaments.isLoading && <li>Loading…</li>}
          {tournaments.error && <li>Error: {tournaments.error.message}</li>}
          {tournaments.data?.map((tournament) => (
            <li key={tournament.id} className="border-b border-border py-2">
              <span className="font-medium">{tournament.name}</span>{" "}
              <span className="text-muted-foreground">/{tournament.slug}</span>
            </li>
          ))}
          {tournaments.data?.length === 0 && (
            <li className="text-muted-foreground">No tournaments yet</li>
          )}
        </ul>
      </section>
    </>
  );
}
